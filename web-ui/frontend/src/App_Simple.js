import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE_URL = 'http://localhost:8000';

function App() {
  const [sourceVideo, setSourceVideo] = useState(null);
  const [targetFace, setTargetFace] = useState(null);
  const [resultVideo, setResultVideo] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [serverStatus, setServerStatus] = useState('checking');
  const [dragOver, setDragOver] = useState({ video: false, face: false });

  useEffect(() => {
    checkServerStatus();
  }, []);

  const checkServerStatus = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/health`, { timeout: 5000 });
      setServerStatus(response.data.face2face_available ? 'online' : 'limited');
    } catch (error) {
      setServerStatus('offline');
    }
  };

  const handleVideoUpload = (e) => {
    const file = e.target.files[0];
    if (file && (file.type.startsWith('video/') || file.type === 'image/gif' || file.type === 'image/webp')) {
      setSourceVideo({ file, name: file.name });
      setMessage('Video uploaded successfully! 📹');
    }
  };

  const handleFaceUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setTargetFace({ file, preview: e.target.result });
        setMessage('Target face uploaded successfully! 👤');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDragOver = (e, type) => {
    e.preventDefault();
    setDragOver(prev => ({ ...prev, [type]: true }));
  };

  const handleDragLeave = (e, type) => {
    e.preventDefault();
    setDragOver(prev => ({ ...prev, [type]: false }));
  };

  const handleDrop = (e, type) => {
    e.preventDefault();
    setDragOver({ video: false, face: false });
    
    const file = e.dataTransfer.files[0];
    
    if (type === 'video' && file && (file.type.startsWith('video/') || file.type === 'image/gif' || file.type === 'image/webp')) {
      setSourceVideo({ file, name: file.name });
      setMessage('Video uploaded successfully! 📹');
    } else if (type === 'face' && file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setTargetFace({ file, preview: e.target.result });
        setMessage('Target face uploaded successfully! 👤');
      };
      reader.readAsDataURL(file);
    }
  };

  const processVideo = async () => {
    if (!sourceVideo || !targetFace) {
      setMessage('Please upload both video and target face');
      return;
    }

    setLoading(true);
    setMessage('Processing face swap... This may take several minutes.');
    setResultVideo(null);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('source_image', targetFace.file);
      formData.append('target_video', sourceVideo.file);
      formData.append('enhancement_model', 'gpen_bfr_512');
      formData.append('include_audio', 'true');

      const response = await axios.post(`${API_BASE_URL}/swap-video`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 600000, // 10 minute timeout
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setProgress(percentCompleted);
        }
      });

      setProgress(100);
      setTimeout(() => {
        setResultVideo(`${API_BASE_URL}${response.data.result_url}`);
        setMessage('✨ Face swap completed successfully!');
        setLoading(false);
      }, 500);

    } catch (error) {
      setLoading(false);
      setProgress(0);
      setMessage(error.response?.data?.detail || '❌ Processing failed. Please try again.');
    }
  };

  const resetAll = () => {
    setSourceVideo(null);
    setTargetFace(null);
    setResultVideo(null);
    setMessage('');
    setProgress(0);
  };

  const getFileSizeText = (file) => {
    if (!file) return '';
    const sizeInMB = (file.file.size / (1024 * 1024)).toFixed(1);
    return `${sizeInMB}MB`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900">
      {/* Header */}
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-4">
            Face2Face AI
          </h1>
          <p className="text-xl text-gray-300 mb-6">Professional Video Face Swap Technology</p>
          
          {/* Server Status */}
          <div className="inline-flex items-center px-4 py-2 rounded-full bg-gray-800/50 backdrop-blur-md">
            <div className={`w-3 h-3 rounded-full mr-2 ${
              serverStatus === 'online' ? 'bg-green-400' : 
              serverStatus === 'limited' ? 'bg-yellow-400' : 'bg-red-400'
            }`}></div>
            <span className="text-sm text-gray-300">
              {serverStatus === 'online' ? 'AI Service Ready' : 
               serverStatus === 'limited' ? 'Limited Service' : 'Service Offline'}
            </span>
          </div>
        </div>

        {/* Main Upload Interface */}
        <div className="max-w-4xl mx-auto">
          
          {/* Upload Video Section */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-4">Upload a Video or GIF/WEBP</h2>
            <div 
              className={`relative border-2 border-dashed rounded-lg p-12 text-center transition-all duration-300 ${
                dragOver.video ? 'border-blue-400 bg-blue-500/10' : 'border-gray-400 hover:border-blue-400'
              } bg-white/5 backdrop-blur-md`}
              onDrop={(e) => handleDrop(e, 'video')}
              onDragOver={(e) => handleDragOver(e, 'video')}
              onDragLeave={(e) => handleDragLeave(e, 'video')}
            >
              {sourceVideo ? (
                <div className="space-y-4">
                  <div className="text-6xl">📹</div>
                  <div>
                    <p className="text-xl font-semibold text-white">{sourceVideo.name}</p>
                    <p className="text-sm text-gray-400">{getFileSizeText(sourceVideo)}</p>
                  </div>
                  <button 
                    onClick={() => setSourceVideo(null)}
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                  >
                    Remove Video
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer block">
                  <div className="text-6xl mb-4">☁️</div>
                  <div className="mb-4">
                    <p className="text-xl font-semibold text-white mb-2">
                      Upload <span className="text-red-400">Video</span> or <span className="text-red-400">GIF/WEBP</span>
                    </p>
                    <p className="text-gray-400">Max 500MB, <span className="text-red-400">Up to 30 minutes</span></p>
                    <p className="text-gray-400 text-sm">(1 credits / second)</p>
                  </div>
                  <input 
                    type="file" 
                    onChange={handleVideoUpload} 
                    accept="video/*,image/gif,image/webp" 
                    className="hidden" 
                  />
                </label>
              )}
            </div>
          </div>

          {/* Upload Target Face Section */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-4">Upload Target face</h2>
            <div 
              className={`relative border-2 border-dashed rounded-lg p-12 text-center transition-all duration-300 ${
                dragOver.face ? 'border-purple-400 bg-purple-500/10' : 'border-gray-400 hover:border-purple-400'
              } bg-white/5 backdrop-blur-md`}
              onDrop={(e) => handleDrop(e, 'face')}
              onDragOver={(e) => handleDragOver(e, 'face')}
              onDragLeave={(e) => handleDragLeave(e, 'face')}
            >
              {targetFace ? (
                <div className="space-y-4">
                  <img 
                    src={targetFace.preview} 
                    alt="Target Face" 
                    className="w-32 h-32 object-cover rounded-full mx-auto border-4 border-purple-400"
                  />
                  <div>
                    <p className="text-xl font-semibold text-white">Target Face Ready</p>
                    <p className="text-sm text-gray-400">{getFileSizeText(targetFace)}</p>
                  </div>
                  <button 
                    onClick={() => setTargetFace(null)}
                    className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                  >
                    Remove Face
                  </button>
                </div>
              ) : (
                <label className="cursor-pointer block">
                  <div className="text-6xl mb-4">☁️</div>
                  <div className="mb-4">
                    <p className="text-xl font-semibold text-white mb-2">Upload Target Face</p>
                    <p className="text-gray-400">Only support face swap for one person now</p>
                  </div>
                  <input 
                    type="file" 
                    onChange={handleFaceUpload} 
                    accept="image/*" 
                    className="hidden" 
                  />
                </label>
              )}
            </div>
          </div>

          {/* Process Button */}
          <div className="text-center mb-8">
            <button
              onClick={processVideo}
              disabled={!sourceVideo || !targetFace || loading || serverStatus === 'offline'}
              className="px-12 py-4 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:from-gray-600 disabled:to-gray-700 text-white font-bold rounded-xl transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed shadow-xl text-xl"
            >
              {loading ? "🤖 Processing..." : "🚀 Start Face Swap"}
            </button>
          </div>

          {/* Progress Bar */}
          {loading && (
            <div className="mb-8">
              <div className="bg-gray-700 rounded-full h-4 overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-purple-500 to-pink-500 h-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <p className="text-center text-gray-300 mt-2">{progress}% Complete</p>
            </div>
          )}

          {/* Message */}
          {message && (
            <div className="text-center mb-8">
              <p className="text-lg text-gray-300 bg-gray-800/50 rounded-lg p-4 backdrop-blur-md">
                {message}
              </p>
            </div>
          )}

          {/* Result Video */}
          {resultVideo && (
            <div className="text-center mb-8">
              <h3 className="text-2xl font-bold text-white mb-4">Result</h3>
              <div className="bg-gray-800/50 rounded-lg p-6 backdrop-blur-md">
                <video 
                  src={resultVideo}
                  controls 
                  className="max-w-full max-h-96 mx-auto rounded-lg"
                  style={{ maxHeight: '400px' }}
                >
                  Your browser does not support video playback.
                </video>
                <div className="mt-4 space-x-4">
                  <a 
                    href={resultVideo}
                    download
                    className="inline-block px-6 py-2 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors"
                  >
                    📥 Download Result
                  </a>
                  <button 
                    onClick={resetAll}
                    className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
                  >
                    🔄 Start New
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;