from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
import uvicorn
import os
import sys
import shutil
import tempfile
from datetime import datetime
import logging
from pathlib import Path
import asyncio
from typing import Optional
import base64
import io
from PIL import Image
import numpy as np

# Add parent directories to Python path to find face2face
current_dir = Path(__file__).parent
project_root = current_dir.parent.parent  # web-ui/backend -> web-ui -> face2face
face2face_root = project_root.parent      # face2face -> Face_Swap_2
main_project = face2face_root.parent      # Face_Swap_2 -> deepfake detection_2025

# Add multiple possible paths
sys.path.insert(0, str(face2face_root))  # Face_Swap_2 level
sys.path.insert(0, str(project_root))    # face2face level
sys.path.insert(0, str(main_project))    # deepfake detection_2025 level

print(f"🔍 Adding to Python path:")
print(f"   - {face2face_root}")
print(f"   - {project_root}")
print(f"   - {main_project}")

# Face2Face imports
try:
    # Try direct import from core
    from face2face.core.face2face import Face2Face 
    from media_toolkit import ImageFile
    FACE2FACE_AVAILABLE = True
    print("✅ Face2Face imported successfully from core!")
except ImportError as e:
    print(f"❌ Core import failed: {e}")
    try:
        # Try the package import
        from face2face import Face2Face
        from media_toolkit import ImageFile
        FACE2FACE_AVAILABLE = True
        print("✅ Face2Face imported from package!")
    except ImportError as e2:
        FACE2FACE_AVAILABLE = False
        print(f"❌ Face2Face not available: {e2}. Running in demo mode.")

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create FastAPI app
app = FastAPI(
    title="Face2Face API",
    description="Professional AI Face Swapping API",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create directories
UPLOAD_DIR = Path("uploads")
RESULTS_DIR = Path("results")
UPLOAD_DIR.mkdir(exist_ok=True)
RESULTS_DIR.mkdir(exist_ok=True)

# Mount static files
app.mount("/results", StaticFiles(directory=RESULTS_DIR), name="results")

# App state for Face2Face
app.state.face2face_available = FACE2FACE_AVAILABLE
app.state.f2f_instance = None

# Initialize Face2Face
if FACE2FACE_AVAILABLE:
    try:
        # Use CPU mode to avoid CUDA dependency issues
        app.state.f2f_instance = Face2Face(device_id=-1)  # -1 for CPU mode
        app.state.face2face_available = True
        logger.info("Face2Face initialized successfully")
        print("🤖 Face2Face initialized in CPU mode")
    except Exception as e:
        logger.error(f"Failed to initialize Face2Face: {e}")
        print(f"❌ Face2Face initialization failed: {e}")
        app.state.face2face_available = False
        app.state.f2f_instance = None

@app.get("/")
async def root():
    return {
        "message": "Face2Face API is running",
        "face2face_available": app.state.face2face_available,
        "timestamp": datetime.now().isoformat()
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "face2face_available": app.state.face2face_available,
        "models_loaded": app.state.f2f_instance is not None
    }

async def save_upload_file(upload_file: UploadFile, destination: Path) -> Path:
    """Save uploaded file to destination"""
    try:
        with destination.open("wb") as buffer:
            shutil.copyfileobj(upload_file.file, buffer)
        return destination
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save file: {e}")

@app.post("/swap-faces")
async def swap_faces(
    source_image: UploadFile = File(..., description="Source face image"),
    target_image: UploadFile = File(..., description="Target image"),
    enhancement_model: str = Form("none", description="Enhancement model to use"),
):
    """
    Perform face swapping between source and target images - Optimized for speed
    """
    if not app.state.face2face_available or app.state.f2f_instance is None:
        raise HTTPException(
            status_code=503, 
            detail="Face2Face service is not available. Please check server configuration."
        )
    
    # Validate file types
    allowed_types = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
    if source_image.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Source image must be JPEG, PNG, or WebP")
    if target_image.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Target image must be JPEG, PNG, or WebP")
    
    # Generate unique filenames
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    source_filename = f"source_{timestamp}_{source_image.filename}"
    target_filename = f"target_{timestamp}_{target_image.filename}"
    result_filename = f"result_{timestamp}.jpg"
    
    source_path = UPLOAD_DIR / source_filename
    target_path = UPLOAD_DIR / target_filename
    result_path = RESULTS_DIR / result_filename
    
    import time
    start_time = time.time()
    
    try:
        # Save uploaded files
        await save_upload_file(source_image, source_path)
        await save_upload_file(target_image, target_path)
        
        logger.info(f"Processing face swap: {source_path} -> {target_path}")
        
        # Use no enhancement by default for faster processing
        enhancement = enhancement_model if enhancement_model != "none" else None
        
        # Run face swap in thread pool to avoid blocking
        loop = asyncio.get_event_loop()
        result_image = await loop.run_in_executor(
            None,
            lambda: app.state.f2f_instance.swap_img_to_img(
                str(source_path), 
                str(target_path), 
                enhance_face_model=enhancement
            )
        )
        
        # Save result
        ImageFile().from_np_array(result_image).save(str(result_path))
        
        processing_time = round(time.time() - start_time, 2)
        logger.info(f"Face swap completed in {processing_time}s: {result_path}")
        
        # Clean up uploaded files
        source_path.unlink(missing_ok=True)
        target_path.unlink(missing_ok=True)
        
        return {
            "success": True,
            "result_url": f"/results/{result_filename}",
            "message": "Face swap completed successfully",
            "enhancement_used": enhancement or "none",
            "processing_time": f"{processing_time}s"
        }
        
    except Exception as e:
        logger.error(f"Face swap failed: {e}")
        
        # Clean up files on error
        source_path.unlink(missing_ok=True)
        target_path.unlink(missing_ok=True)
        result_path.unlink(missing_ok=True)
        
        raise HTTPException(
            status_code=500,
            detail=f"Face swap processing failed: {str(e)}"
        )

@app.post("/swap-video")
async def swap_video(
    source_image: UploadFile = File(..., description="Source face image"),
    target_video: UploadFile = File(..., description="Target video"),
    enhancement_model: str = Form("none", description="Enhancement model to use"),
):
    """
    Perform face swapping on a video - Optimized for speed
    """
    if not app.state.face2face_available or app.state.f2f_instance is None:
        raise HTTPException(
            status_code=503, 
            detail="Face2Face service is not available. Please check server configuration."
        )
    
    # Validate file types
    allowed_image_types = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
    allowed_video_types = {"video/mp4", "video/avi", "video/mov", "video/webm", "image/gif"}
    
    if source_image.content_type not in allowed_image_types:
        raise HTTPException(status_code=400, detail="Source must be an image (JPEG, PNG, or WebP)")
    if target_video.content_type not in allowed_video_types:
        raise HTTPException(status_code=400, detail="Target must be a video (MP4, AVI, MOV, WebM, or GIF)")
    
    # Generate unique filenames
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    source_filename = f"source_{timestamp}_{source_image.filename}"
    target_filename = f"target_{timestamp}_{target_video.filename}"
    result_filename = f"result_{timestamp}.mp4"
    
    source_path = UPLOAD_DIR / source_filename
    target_path = UPLOAD_DIR / target_filename
    result_path = RESULTS_DIR / result_filename
    
    import time
    start_time = time.time()
    
    try:
        # Save uploaded files
        await save_upload_file(source_image, source_path)
        await save_upload_file(target_video, target_path)
        
        logger.info(f"Processing video face swap: {source_path} -> {target_path}")
        
        # Use no enhancement by default for faster processing
        enhancement = enhancement_model if enhancement_model != "none" else None
        
        # Run video swap in thread pool to avoid blocking
        loop = asyncio.get_event_loop()
        result_video = await loop.run_in_executor(
            None,
            lambda: app.state.f2f_instance.swap_video(
                video=str(target_path),
                faces=str(source_path),
                enhance_face_model=enhancement,
                include_audio=True
            )
        )
        
        # Save the result video
        result_video.save(str(result_path))
        
        processing_time = round(time.time() - start_time, 2)
        logger.info(f"Video face swap completed in {processing_time}s: {result_path}")
        
        # Clean up uploaded files
        source_path.unlink(missing_ok=True)
        target_path.unlink(missing_ok=True)
        
        return {
            "success": True,
            "result_url": f"/results/{result_filename}",
            "message": "Video face swap completed successfully",
            "enhancement_used": enhancement or "none",
            "processing_time": f"{processing_time}s"
        }
        
    except Exception as e:
        logger.error(f"Video face swap failed: {e}")
        
        # Clean up files on error
        source_path.unlink(missing_ok=True)
        target_path.unlink(missing_ok=True)
        result_path.unlink(missing_ok=True)
        
        raise HTTPException(
            status_code=500,
            detail=f"Video face swap processing failed: {str(e)}"
        )

@app.post("/enhance-face")
async def enhance_face(
    image: UploadFile = File(..., description="Image to enhance"),
    enhancement_model: str = Form("gpen_bfr_512", description="Enhancement model to use"),
):
    """
    Enhance face quality in an image without swapping
    """
    if not app.state.face2face_available or app.state.f2f_instance is None:
        raise HTTPException(
            status_code=503, 
            detail="Face2Face service is not available"
        )
    
    # Validate file type
    allowed_types = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
    if image.content_type not in allowed_types:
        raise HTTPException(status_code=400, detail="Image must be JPEG, PNG, or WebP")
    
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    input_filename = f"enhance_input_{timestamp}_{image.filename}"
    result_filename = f"enhanced_{timestamp}.jpg"
    
    input_path = UPLOAD_DIR / input_filename
    result_path = RESULTS_DIR / result_filename
    
    try:
        # Save uploaded file
        await save_upload_file(image, input_path)
        
        logger.info(f"Enhancing face: {input_path}")
        
        # Enhance face
        loop = asyncio.get_event_loop()
        enhanced_image = await loop.run_in_executor(
            None,
            lambda: app.state.f2f_instance.enhance_faces(
                image=str(input_path),
                model=enhancement_model
            )
        )
        
        # Save result
        ImageFile().from_np_array(enhanced_image).save(str(result_path))
        
        logger.info(f"Face enhancement completed: {result_path}")
        
        # Clean up input file
        input_path.unlink(missing_ok=True)
        
        return {
            "success": True,
            "result_url": f"/results/{result_filename}",
            "message": "Face enhancement completed successfully",
            "enhancement_used": enhancement_model
        }
        
    except Exception as e:
        logger.error(f"Face enhancement failed: {e}")
        
        # Clean up files on error
        input_path.unlink(missing_ok=True)
        result_path.unlink(missing_ok=True)
        
        raise HTTPException(
            status_code=500,
            detail=f"Face enhancement failed: {str(e)}"
        )

@app.get("/models")
async def get_available_models():
    """Get list of available enhancement models"""
    models = [
        {
            "id": "none",
            "name": "No Enhancement",
            "description": "Fast processing, basic quality",
            "quality": "Basic",
            "speed": "Fastest"
        },
        {
            "id": "gpen_bfr_256",
            "name": "GPEN 256px",
            "description": "Light enhancement, good for web",
            "quality": "Good",
            "speed": "Fast"
        },
        {
            "id": "gpen_bfr_512",
            "name": "GPEN 512px",
            "description": "Balanced quality and speed",
            "quality": "High",
            "speed": "Medium"
        },
        {
            "id": "gpen_bfr_1024",
            "name": "GPEN 1024px",
            "description": "High quality enhancement",
            "quality": "Very High",
            "speed": "Slower"
        },
        {
            "id": "gfpgan_1.4",
            "name": "GFPGAN 1.4",
            "description": "Professional face restoration",
            "quality": "Professional",
            "speed": "Slow"
        }
    ]
    
    return {
        "models": models,
        "default": "gpen_bfr_512",
        "face2face_available": app.state.face2face_available
    }

if __name__ == "__main__":
    print("🚀 Starting Face2Face API Server...")
    print(f"🤖 Face2Face Available: {app.state.face2face_available}")
    print(f"🌐 Frontend URL: http://localhost:3000")
    print(f"📡 API URL: http://localhost:8000")
    print(f"📚 API Docs: http://localhost:8000/docs")
    
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=False,  # Disable reload to prevent crashes
        log_level="info"
    )