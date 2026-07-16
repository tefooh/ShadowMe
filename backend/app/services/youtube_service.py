from youtube_transcript_api import YouTubeTranscriptApi
from urllib.parse import urlparse, parse_qs
import logging
import re
import os
import uuid
import yt_dlp
from groq import Groq
import subprocess
import math
import time
from .whisper_service import transcribe_audio

logger = logging.getLogger(__name__)

# Add local ffmpeg to PATH if it exists
ffmpeg_path = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "ffmpeg-8.0.1-essentials_build", "bin"))
if os.path.exists(ffmpeg_path) and ffmpeg_path not in os.environ["PATH"]:
    os.environ["PATH"] += os.pathsep + ffmpeg_path
    logger.info(f"Added ffmpeg to PATH: {ffmpeg_path}")


def extract_video_id(url: str) -> str:
    """Extract video ID from YouTube URL."""
    try:
        parsed = urlparse(url)
        if 'youtu.be' in parsed.netloc:
            video_id = parsed.path.lstrip('/')
            # Remove any query parameters
            if '?' in video_id:
                video_id = video_id.split('?')[0]
            return video_id
        qs = parse_qs(parsed.query)
        video_ids = qs.get('v')
        if not video_ids:
            raise ValueError(f"No video ID found in URL: {url}")
        return video_ids[0]
    except Exception as e:
        logger.error(f"Failed to extract video ID from URL {url}: {e}")
        raise ValueError(f"Invalid YouTube URL format: {url}")

def _download_audio_and_transcribe(url: str) -> str:
    """
    Download audio from YouTube video and transcribe it using Whisper.
    Optimized to download mp3 audio only and split large files to avoid Groq API limits.
    """
    audio_file = None
    try:
        logger.info(f"Attempting to download audio and transcribe for {url}")
        
        # Create a unique temporary filename base
        temp_base = f"temp_audio_{uuid.uuid4()}"
        
        # Clients to try in order
        clients_to_try = ['android', 'ios', 'tv', 'mweb', 'android_creator', 'web_creator', 'web']
        
        start_time = time.time()
        download_success = False
        
        for client in clients_to_try:
            try:
                logger.info(f"Attempting download with client: {client}")
                
                # Configure yt-dlp
                ydl_opts = {
                    'quiet': True,
                    'format': 'bestaudio/best',
                    'outtmpl': f"{temp_base}.%(ext)s",
                    'postprocessors': [{
                        'key': 'FFmpegExtractAudio',
                        'preferredcodec': 'mp3',
                        'preferredquality': '192',
                    }],
                    'extractor_args': {
                        'youtube': {
                            'player_client': [client],
                        }
                    }
                }
                
                # Add local ffmpeg to path is already handled at module level, but ensure yt-dlp finds it
                if ffmpeg_path:
                        ydl_opts['ffmpeg_location'] = ffmpeg_path
                
                # Check for cookies.txt
                cookies_path = os.path.join(os.getcwd(), 'cookies.txt')
                if os.path.exists(cookies_path):
                    logger.info(f"Using cookies from {cookies_path}")
                    ydl_opts['cookiefile'] = cookies_path
                
                with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                    ydl.download([url])
                
                download_success = True
                logger.info(f"Download successful with client: {client}")
                break
                
            except Exception as e:
                logger.warning(f"Download failed with client {client}: {e}")
                
                # Retry web clients with 'best' format (video+audio) if bestaudio fails
                if client in ['web', 'mweb', 'web_creator'] and "Requested format is not available" in str(e):
                    try:
                        logger.info(f"Retrying {client} with format 'best'...")
                        ydl_opts['format'] = 'best'
                        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
                            ydl.download([url])
                        download_success = True
                        logger.info(f"Download successful with client: {client} (format='best')")
                        break
                    except Exception as e2:
                        logger.warning(f"Retry with format 'best' failed for {client}: {e2}")
                
                continue
        
        if not download_success:
            raise RuntimeError("All download attempts with different clients failed.")
            
        # The file will result in .mp3 extension due to postprocessor
        downloaded_file = f"{temp_base}.mp3"
        
        # Fallback search if exact name match fails
        if not os.path.exists(downloaded_file):
            for file in os.listdir(os.getcwd()):
                if file.startswith(temp_base) and file.endswith(".mp3"):
                    downloaded_file = os.path.join(os.getcwd(), file)
                    break
        
        if not downloaded_file or not os.path.exists(downloaded_file):
            raise RuntimeError("Audio file not found after download")
            
        file_size_mb = os.path.getsize(downloaded_file) / (1024 * 1024)
        logger.info(f"File downloaded successfully: {downloaded_file}, Size: {file_size_mb:.2f} MB")
        
        # Check file size limit (Groq limit is typically ~25MB)
        LIMIT_MB = 24  # slightly safety buffer
        
        if file_size_mb > LIMIT_MB:
            logger.info(f"File size {file_size_mb:.2f}MB exceeds limit of {LIMIT_MB}MB. Splitting into chunks...")
            
            # Create chunks directory
            chunks_dir = f"{temp_base}_chunks"
            os.makedirs(chunks_dir, exist_ok=True)
            
            # Use ffmpeg to split into 10 minute chunks (600 seconds)
            chunk_pattern = os.path.join(chunks_dir, "chunk_%03d.mp3")
            
            # Construct ffmpeg command
            cmd = [
                'ffmpeg', '-i', downloaded_file,
                '-f', 'segment',
                '-segment_time', '600',  # 10 minutes
                '-c', 'copy',
                chunk_pattern
            ]
            
            # Check if we need to use the specific ffmpeg path
            if ffmpeg_path:
                 ffmpeg_exe = os.path.join(ffmpeg_path, 'ffmpeg.exe')
                 if os.path.exists(ffmpeg_exe):
                     cmd[0] = ffmpeg_exe
                 elif os.path.exists(os.path.join(ffmpeg_path, 'ffmpeg')): 
                     cmd[0] = os.path.join(ffmpeg_path, 'ffmpeg')

            logger.info(f"Running ffmpeg split: {' '.join(cmd)}")
            subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
            
            # Collect chunks
            chunk_files = sorted([os.path.join(chunks_dir, f) for f in os.listdir(chunks_dir) if f.endswith('.mp3')])
            logger.info(f"Split into {len(chunk_files)} chunks. Starting sequential transcription...")
            
            # Transcribe chunks in parallel
            from concurrent.futures import ThreadPoolExecutor, as_completed
            
            logger.info(f"Split into {len(chunk_files)} chunks. Starting parallel transcription...")
            
            # Map valid file paths to indices to preserve order
            chunk_map = {chunk_file: i for i, chunk_file in enumerate(chunk_files)}
            results = [None] * len(chunk_files)
            
            with ThreadPoolExecutor(max_workers=3) as executor:  # Limit concurrent requests to avoid rate limits
                future_to_file = {executor.submit(transcribe_audio, chunk_file): chunk_file for chunk_file in chunk_files}
                
                for future in as_completed(future_to_file):
                    chunk_file = future_to_file[future]
                    index = chunk_map[chunk_file]
                    try:
                        transcript_part = future.result()
                        results[index] = transcript_part
                        logger.info(f"Completed chunk {index+1}/{len(chunk_files)}")
                    except Exception as e:
                        logger.error(f"Failed to transcribe chunk {chunk_file}: {e}")
                        raise
            
            # Check for any failures
            if any(r is None for r in results):
                raise RuntimeError("One or more chunks failed to transcribe")
                
            text = " ".join(results)
            
            # Cleanup chunks
            try:
                for f in chunk_files:
                    os.remove(f)
                os.rmdir(chunks_dir)
            except Exception as e:
                logger.warning(f"Error cleaning up chunks: {e}")
            
        else:
            logger.info("File size within limits, transcribing directly...")
            text = transcribe_audio(downloaded_file)
        
        return text
        
    except Exception as e:
        logger.error(f"Failed to download/transcribe audio: {e}")
        raise
    finally:
        # Cleanup
        if 'downloaded_file' in locals() and downloaded_file and os.path.exists(downloaded_file):
            try:
                os.remove(downloaded_file)
            except Exception as e:
                logger.warning(f"Failed to remove temporary file {downloaded_file}: {e}")

def split_into_sentences(text: str) -> list[str]:
    """
    Split text into sentences using improved regex.
    Preserves contractions (there's, it's, don't) and handles punctuation properly.
    """
    # Normalize whitespace - replace multiple spaces/newlines with single space
    text = re.sub(r'\s+', ' ', text).strip()
    
    # Fix common YouTube transcript issues
    # Preserve contractions by ensuring apostrophes in contractions stay intact
    # Common contractions: there's, it's, don't, can't, won't, I'm, you're, etc.
    
    # Split on sentence boundaries (., !, ?)
    # Only split when followed by space and uppercase letter or end of string
    # This preserves abbreviations and contractions
    sentences = re.split(r'(?<=[.!?])(?:\s+)(?=[A-Z])', text)
    
    # Clean up each sentence
    cleaned_sentences = []
    for sentence in sentences:
        # Strip whitespace
        sentence = sentence.strip()
        
        # Skip empty or very short sentences (< 3 chars)
        if len(sentence) < 3:
            continue
            
        # Ensure sentence ends with punctuation
        if sentence and sentence[-1] not in '.!?':
            sentence += '.'
            
        cleaned_sentences.append(sentence)
    
    return cleaned_sentences

def get_transcript(url: str) -> str:
    """
    Fetch transcript from YouTube video.
    Supports multiple language fallback.
    Uses youtube-transcript-api 1.2.3+ API.
    """
    video_id = None
    try:
        video_id = extract_video_id(url)
        logger.info(f"Fetching transcript for video ID: {video_id}")
        
        ytt_api = YouTubeTranscriptApi()
        
        # Try multiple languages in order of preference
        languages = ['en', 'en-US', 'en-GB']
        
        fetched_transcript = None
        for lang in languages:
            try:
                fetched_transcript = ytt_api.fetch(video_id, languages=[lang])
                logger.info(f"Successfully fetched transcript in language: {lang}")
                break
            except Exception:
                continue
        
        text = ""
        if fetched_transcript:
            raw_data = fetched_transcript.to_raw_data()
            text = " ".join([item['text'] for item in raw_data])
            logger.info(f"Successfully extracted {len(raw_data)} transcript segments")
        else:
            # Try to get any available transcript
            try:
                transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
                transcript_list = YouTubeTranscriptApi.list_transcripts(video_id)
                # Filter for any English transcript (en, en-US, en-GB, en-CA, etc.)
                english_transcripts = [t for t in transcript_list if t.language_code.startswith('en')]
                
                if english_transcripts:
                    # Prefer standard 'en' if available, otherwise take the first one
                    transcript = next((t for t in english_transcripts if t.language_code == 'en'), english_transcripts[0])
                    logger.info(f"Found English transcript variant: {transcript.language_code}")
                    fetched_transcript = transcript.fetch()
                    raw_data = fetched_transcript.to_raw_data()
                    text = " ".join([item['text'] for item in raw_data])
                    logger.info(f"Fetched {transcript.language_code} transcript from available transcripts")
                else:
                    raise Exception("No English transcript found in available list")
            except Exception as e:
                logger.warning(f"No transcript found via API: {e}. Attempting fallback to audio transcription...")
                try:
                    text = _download_audio_and_transcribe(url)
                    logger.info("Successfully transcribed audio using Whisper fallback")
                except Exception as fallback_error:
                    logger.error(f"Fallback transcription failed: {fallback_error}")
                    raise RuntimeError(f"No transcript available for video {video_id}. The video may not have captions enabled, and audio transcription failed.")
        
        # Enhance punctuation with Groq AI
        enhanced_text = enhance_punctuation_with_groq(text)
        
        return enhanced_text
        
    except ValueError as e:
        # Invalid URL format
        logger.error(str(e))
        raise RuntimeError(str(e))
    except Exception as e:
        error_msg = f"Unexpected error fetching transcript for {video_id if video_id else 'unknown'}: {str(e)}"
        logger.error(error_msg)
        raise RuntimeError(error_msg)


def enhance_punctuation_with_groq(text: str) -> str:
    """
    Use Groq to add punctuation and capitalization to text.
    """
    try:
        api_key = os.getenv("GROQ_API_KEY")
        if not api_key:
            logger.warning("GROQ_API_KEY not found, skipping punctuation enhancement")
            return text

        client = Groq(api_key=api_key)
        
        completion = client.chat.completions.create(
            messages=[
                {
                    "role": "system",
                    "content": (
                        "You are an expert at editing and formatting transcripts. Your task is to:\n"
                        "1. Add proper punctuation (periods, commas, question marks) and capitalization.\n"
                        "2. Ensure contractions are correctly formatted (e.g., ensure 'I'm', 'you're', 'it's', 'don't' have the apostrophe and are not separated like 'it s').\n"
                        "3. Remove filler words (like 'umm', 'uh', 'ah') and stuttering.\n"
                        "4. Do NOT change, add, or remove any other words. Keep the original wording and meaning intact.\n"
                        "Return ONLY the cleaned and punctuated text."
                    )
                },
                {
                    "role": "user",
                    "content": text
                }
            ],
            model="llama-3.3-70b-versatile",
            temperature=0.1,
            max_completion_tokens=8192,
            top_p=1,
        )
        
        return completion.choices[0].message.content.strip()
    except Exception as e:
        logger.error(f"Failed to enhance punctuation with Groq: {e}")
        return text

def get_transcript_sentences(url: str) -> dict:
    """
    Fetch transcript and split into sentences.
    Returns structured data with sentences and formatted transcript.
    """
    try:
        # Get full transcript text (already enhanced with Groq)
        full_text = get_transcript(url)
        
        # Split into sentences
        sentences = split_into_sentences(full_text)
        
        # Create formatted transcript with double newlines for clear separation
        formatted_transcript = "\n\n".join(sentences)
        
        logger.info(f"Split transcript into {len(sentences)} sentences")
        
        return {
            "sentences": sentences,
            "total_sentences": len(sentences),
            "formatted_transcript": formatted_transcript,  # Each sentence separated by blank line
            "full_text": full_text
        }
    except Exception as e:
        logger.error(f"Error getting transcript sentences: {e}")
        raise
