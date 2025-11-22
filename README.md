# Face2Face Web Application

A modern web application for face swapping using AI technology. This project provides both image and video face swapping capabilities through an intuitive web interface.

## Features

- **Image Face Swapping**: Swap faces between two images instantly
- **Video Face Swapping**: Swap faces in videos with audio preservation
- **Real-time Progress Tracking**: See processing progress in real-time
- **Face Enhancement**: Optional face quality enhancement
- **Web Interface**: Easy-to-use drag-and-drop interface
- **FastAPI Backend**: High-performance REST API
- **React Frontend**: Modern, responsive user interface

## Technology Stack

- **Backend**: Python 3.10, FastAPI, Face2Face AI Library
- **Frontend**: React 18, Tailwind CSS
- **AI Models**: ONNX Runtime, InsightFace models
- **Media Processing**: OpenCV, PIL

## Quick Start

### Prerequisites
- Python 3.10 or higher
- Node.js 16 or higher
- Git

### Installation

1. Clone the repository:
```bash
git clone https://github.com/nemishsapara69/face2face-ai-web-app.git
cd face2face-ai-web-app
```

2. Set up Python environment:
```bash
python -m venv face2face_env310
face2face_env310\Scripts\activate  # Windows
pip install -r web-ui/backend/requirements.txt
```

3. Install frontend dependencies:
```bash
cd web-ui/frontend
npm install
```

### Running the Application

**Option 1: Use the launcher script**
```bash
start_application.bat  # Windows
```

**Option 2: Manual startup**

Terminal 1 (Backend):
```bash
face2face_env310\Scripts\activate
cd web-ui/backend
python main.py
```

Terminal 2 (Frontend):
```bash
cd web-ui/frontend
npm start
```

The application will be available at:
- Frontend: http://localhost:3000
- Backend API: http://localhost:8000

## API Endpoints

- `POST /swap-faces` - Swap faces in images
- `POST /swap-video` - Swap faces in videos
- `POST /enhance-face` - Enhance face quality
- `GET /models` - List available models
- `GET /health` - Health check

## Project Structure

```
face2face-web/
├── face2face/              # Core AI library
├── web-ui/
│   ├── backend/           # FastAPI server
│   └── frontend/          # React application
├── face2face_env310/      # Python virtual environment
├── start_application.bat  # Launcher script
└── README.md
```

## Usage

1. Open the web application in your browser
2. Upload a source image/video (the face you want to swap from)
3. Upload a target image/video (where you want to place the face)
4. Click "Swap Faces" and wait for processing
5. Download your result

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the MIT License - see the LICENSE file for details. 
```
With the device_id setting you can set the GPU device id. This also allows to run face2face in multiple processes on
different GPUs.

## Swap faces from one image to another
```python
swapped_img = f2f.swap_img_to_img("path/to/src.jpg", "path/to/target.jpg")
```
## Face swapping with face embeddings

Create a face embedding with the add_face function reuse those embeddings later.
```python
# create a face embedding and save it to disk. 
embedding = f2f.add_face("my_new_face", "path/to/my_portrait_image.jpg", save=True)
# Swap all faces in the image or video with the face(s) in the face embedding
swapped = f2f.swap(media="path/to/my_img_or_video.jpg", faces="my_new_face")
```
If argument save=true is set, the face embedding is persisted and the f2f.swap function can be used later with the same face_name, even after restarting the project.
In case you provide an image with multiple persons, you can provide a list of names and an embedding for each person from left to right is created. 

## Face swapping with face recognition (swap pairs)

After an embedding was created, we can recognize / identify those persons.
Then the identified persons can specifically be swapped with defined swap pairs.
If the faces argument is provided as dict, the swap function recognizes and swaps the face-pairs correspondingly.

```python
# Swap faces with defined swap pairs
# This function will swap the faces of trump with hagrid and biden with ron.
# assumption the faces [trump, hagrid, biden, ron] are already added with f2f.add_face
swapped = f2f.swap_pairs(
  media="path/to/my_img_or_video.mp4", 
  faces={
      "trump": "hagrid",
      "biden": "ron"
  }
)
```


## Face swapping with a generator
Iteratively swapping from a list of images

```python
def my_image_generator():
  for i in range(100):
    yield cv2.imread(f"image_{i}.jpg")

# for swapping to always the same face
for swapped_img in f2f.swap_to_face_generator(faces="my_embedding", target_img_generator=my_image_generator()):
  cv2.imshow("swapped", swapped_img)
  cv2.waitKey(1)

# including face recognition
for swapped_img in f2f.swap_pairs_generator(target_img_generator=my_image_generator(), swap_pairs={"trump": "hagrid"}):
  cv2.imshow("swapped", swapped_img)
  cv2.waitKey(1)

```

## Face enhancing

The roop (inswapper) model operates on low resolution - what can harm the result face quality. 
However, there exist AI models, which can enhance the face quality by upscaling the image.
We provide different models for face enhancement: [gfpgan_1.4](https://github.com/TencentARC/GFPGAN), 
and the [gpen](https://github.com/yangxy/GPEN) family.
Check model_definitions.py for the available models.
You can upscale up to 2048 with the GPEN model --> higher quality + higher runtime.
```python
swapped_img = f2f.swap(media="path/to/my_img_or_video.mp4", enhance_face_model='gpen_bfr_512')
```
The corresponding model is automatically downloaded and used when enhance_faces is set to True.

### Face-enhancing without face-swapping

Alternatively you can enhance faces directly without applying a swap. 
```python
# enhance all faces in the image
enhanced_img = f2f.enhance_faces(image="path/to/my_img.jpg", enhance_face_model='gpen_bfr_512')
# enhance a specific face.
target_img = cv2.imread("path/to/my_img.jpg")
detected_face = f2f.detect_faces(target_img)[0]  # In this case we simply take the first one
enhanced_img = f2f.enhance_single_face(target_img, detected_face, enhance_face_model='gpen_bfr_512')
```

# Disclaimer

The author is not responsible for any misuse of the repository. Face swapping is a powerful technology that can be used for good and bad purposes.
Please use it responsibly and do not harm others. Do not publish any images without the consent of the people in the images.

