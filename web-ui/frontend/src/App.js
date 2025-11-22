import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE_URL = 'http://localhost:8000';

function App() {
  const [mode, setMode] = useState('photo'); // 'photo' or 'video'
  const [sourceVideo, setSourceVideo] = useState(null);
  const [sourceImage, setSourceImage] = useState(null);
  const [targetImage, setTargetImage] = useState(null);
  const [targetFace, setTargetFace] = useState(null);
  const [resultVideo, setResultVideo] = useState(null);
  const [resultImage, setResultImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [serverStatus, setServerStatus] = useState('checking');
  const [dragOver, setDragOver] = useState({ video: false, face: false, source: false, target: false });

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
    } else {
      setMessage('❌ Please upload a video file (MP4, AVI, MOV, GIF, WEBP)');
    }
  };

  const handleImageUpload = (e, type) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/') && !file.type.includes('gif') && !file.type.includes('webp')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (type === 'source') {
          setSourceImage({ file, preview: e.target.result });
          setMessage('Source image uploaded successfully! 👤');
        } else {
          setTargetImage({ file, preview: e.target.result });
          setMessage('Target image uploaded successfully! 🖼️');
        }
      };
      reader.readAsDataURL(file);
    } else {
      setMessage('❌ Please upload a valid image file (JPG, PNG, etc.) - not video or GIF');
    }
  };

  const handleFaceUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('image/') && !file.type.includes('gif') && !file.type.includes('webp')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setTargetFace({ file, preview: e.target.result });
        setMessage('Target face uploaded successfully! 👤');
      };
      reader.readAsDataURL(file);
    } else {
      setMessage('❌ Target face must be an image file (JPG, PNG, etc.) - not video or GIF');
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
    setDragOver({ video: false, face: false, source: false, target: false });
    
    const file = e.dataTransfer.files[0];
    
    if (!file) {
      setMessage('❌ No file detected. Please try again.');
      return;
    }
    
    if (type === 'video') {
      if (file.type.startsWith('video/') || file.type === 'image/gif' || file.type === 'image/webp') {
        setSourceVideo({ file, name: file.name });
        setMessage('Video uploaded successfully! 📹');
      } else {
        setMessage('❌ Please upload a video file (MP4, AVI, MOV, GIF, WEBP)');
      }
    } else if (type === 'face') {
      if (file.type.startsWith('image/') && !file.type.includes('gif') && !file.type.includes('webp')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setTargetFace({ file, preview: e.target.result });
          setMessage('Target face uploaded successfully! 👤');
        };
        reader.readAsDataURL(file);
      } else {
        setMessage('❌ Target face must be an image file (JPG, PNG, etc.) - not video or GIF');
      }
    } else if (type === 'source') {
      if (file.type.startsWith('image/') && !file.type.includes('gif') && !file.type.includes('webp')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setSourceImage({ file, preview: e.target.result });
          setMessage('Source image uploaded successfully! 👤');
        };
        reader.readAsDataURL(file);
      } else {
        setMessage('❌ Source face must be an image file (JPG, PNG, etc.) - not video or GIF');
      }
    } else if (type === 'target') {
      if (file.type.startsWith('image/') && !file.type.includes('gif') && !file.type.includes('webp')) {
        const reader = new FileReader();
        reader.onload = (e) => {
          setTargetImage({ file, preview: e.target.result });
          setMessage('Target image uploaded successfully! 🖼️');
        };
        reader.readAsDataURL(file);
      } else {
        setMessage('❌ Target image must be an image file (JPG, PNG, etc.) - not video or GIF');
      }
    }
  };

  const processPhoto = async () => {
    if (!sourceImage || !targetImage) {
      setMessage('Please upload both source and target images');
      return;
    }

    setLoading(true);
    setMessage('🎨 Starting face swap...');
    setResultImage(null);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('source_image', sourceImage.file);
      formData.append('target_image', targetImage.file);
      formData.append('enhancement_model', 'none'); // No enhancement for speed

      // Smooth progress animation
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 5, 90));
      }, 150);

      const response = await axios.post(`${API_BASE_URL}/swap-faces`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
        onUploadProgress: (progressEvent) => {
          const uploadPercent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          if (uploadPercent >= 100) {
            setMessage('🤖 Processing with AI...');
          }
        }
      });

      clearInterval(progressInterval);
      setProgress(100);
      setResultImage(`${API_BASE_URL}${response.data.result_url}`);
      const procTime = response.data.processing_time || 'completed';
      setMessage(`✨ Face swap completed in ${procTime}!`);
      setLoading(false);

    } catch (error) {
      setLoading(false);
      setProgress(0);
      setMessage(error.response?.data?.detail || '❌ Photo processing failed. Please try again.');
    }
  };

  const processVideo = async () => {
    if (!sourceVideo || !targetFace) {
      setMessage('Please upload both video and target face');
      return;
    }

    setLoading(true);
    setMessage('⏱️ Starting video processing...');
    setResultVideo(null);
    setProgress(0);

    try {
      const formData = new FormData();
      formData.append('source_image', targetFace.file);
      formData.append('target_video', sourceVideo.file);
      formData.append('enhancement_model', 'none'); // No enhancement for faster processing

      setMessage('📤 Uploading files...');
      setProgress(5);

      // Simulate smooth progress during upload
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev < 30) return prev + 2;
          if (prev < 50) return prev + 1;
          if (prev < 70) return prev + 0.5;
          return prev;
        });
      }, 500);

      const response = await axios.post(`${API_BASE_URL}/swap-video`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 1800000,
        onUploadProgress: (progressEvent) => {
          const uploadPercent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setProgress(Math.min(uploadPercent * 0.15, 15));
          if (uploadPercent >= 100) {
            setMessage('🎬 Files uploaded! AI is swapping faces in video frames...');
          }
        }
      });

      clearInterval(progressInterval);
      setProgress(95);
      setMessage('✅ Processing complete! Loading result...');
      
      if (response.data && response.data.result_url) {
        setTimeout(async () => {
          try {
            await axios.head(`${API_BASE_URL}${response.data.result_url}`, { timeout: 5000 });
            
            setProgress(100);
            setResultVideo(`${API_BASE_URL}${response.data.result_url}`);
            const procTime = response.data.processing_time || 'completed';
            setMessage(`✨ Video face swap completed in ${procTime}!`);
            setLoading(false);
          } catch (fileError) {
            console.error('Result file not accessible:', fileError);
            setLoading(false);
            setMessage('⚠️ Processing completed but result file not ready. Check backend logs.');
          }
        }, 1000);
      } else {
        console.log('Unexpected response format:', response.data);
        setLoading(false);
        setProgress(100);
        setMessage('⚠️ Processing may have completed. Check backend logs for result file.');
      }

    } catch (error) {
      setLoading(false);
      setProgress(0);
      console.error('Video processing error:', error);
      
      // More detailed error handling
      if (error.code === 'ECONNABORTED' || error.code === 'ECONNRESET') {
        setMessage('⏰ Request timeout. Video may still be processing in background. Check backend logs.');
      } else if (error.response) {
        const errorMsg = error.response?.data?.detail || `Server error: ${error.response.status} ${error.response.statusText}`;
        setMessage(`❌ ${errorMsg}`);
      } else if (error.request) {
        setMessage('❌ No response from server. Check if backend is running on port 8000.');
      } else {
        setMessage(`❌ Error: ${error.message}`);
      }
    }
  };

  const resetAll = () => {
    setSourceVideo(null);
    setSourceImage(null);
    setTargetImage(null);
    setTargetFace(null);
    setResultVideo(null);
    setResultImage(null);
    setMessage('');
    setProgress(0);
  };

  const getFileSizeText = (file) => {
    if (!file) return '';
    const sizeInMB = (file.file.size / (1024 * 1024)).toFixed(1);
    return `${sizeInMB}MB`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 relative overflow-hidden">
      {/* Background Video */}
      <video 
        autoPlay 
        loop 
        muted 
        playsInline
        className="fixed top-0 left-0 w-full h-full object-cover z-0 opacity-20"
        style={{ filter: 'blur(2px)' }}
      >
        <source src="/background.mp4" type="video/mp4" />
      </video>
      
      {/* Overlay to darken video */}
      <div className="fixed top-0 left-0 w-full h-full bg-black/50 z-10"></div>
      
      {/* Content */}
      <div className="relative z-20">
        {/* Header */}
        <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent mb-4">
            Face2Face AI
          </h1>
          <p className="text-xl text-gray-300 mb-6">Professional Photo & Video Face Swap Technology</p>
          
          {/* Mode Toggle */}
          <div className="flex justify-center mb-6">
            <div className="bg-gray-800/50 rounded-full p-1 backdrop-blur-md">
              <button
                onClick={() => setMode('photo')}
                className={`px-6 py-2 rounded-full transition-all duration-300 ${
                  mode === 'photo' 
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                📸 Photo Mode
              </button>
              <button
                onClick={() => setMode('video')}
                className={`px-6 py-2 rounded-full transition-all duration-300 ${
                  mode === 'video' 
                    ? 'bg-gradient-to-r from-blue-500 to-cyan-500 text-white' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                🎬 Video Mode
              </button>
            </div>
          </div>
          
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
          
          {/* Photo Mode Interface */}
          {mode === 'photo' && (
            <>
              {/* Source Image Upload */}
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-white mb-4">Upload Source Face</h2>
                <div 
                  className={`relative border-2 border-dashed rounded-lg p-12 text-center transition-all duration-300 ${
                    dragOver.source ? 'border-purple-400 bg-purple-500/10' : 'border-gray-400 hover:border-purple-400'
                  } bg-white/5 backdrop-blur-md`}
                  onDrop={(e) => handleDrop(e, 'source')}
                  onDragOver={(e) => handleDragOver(e, 'source')}
                  onDragLeave={(e) => handleDragLeave(e, 'source')}
                >
                  {sourceImage ? (
                    <div className="space-y-4">
                      <img 
                        src={sourceImage.preview} 
                        alt="Source Image" 
                        className="w-48 h-48 object-cover rounded-lg mx-auto border-4 border-purple-400 shadow-lg"
                      />
                      <div>
                        <p className="text-xl font-semibold text-white">Source Face Ready</p>
                        <p className="text-sm text-gray-400">{getFileSizeText(sourceImage)}</p>
                      </div>
                      <button 
                        onClick={() => setSourceImage(null)}
                        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                      >
                        Remove Image
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer block">
                      <div className="text-6xl mb-4">☁️</div>
                      <div className="mb-4">
                        <p className="text-xl font-semibold text-white mb-2">Upload Source Face</p>
                        <p className="text-gray-400">The face you want to apply</p>
                      </div>
                      <input 
                        type="file" 
                        onChange={(e) => handleImageUpload(e, 'source')} 
                        accept="image/*" 
                        className="hidden" 
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Target Image Upload */}
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-white mb-4">Upload Target Image</h2>
                <div 
                  className={`relative border-2 border-dashed rounded-lg p-12 text-center transition-all duration-300 ${
                    dragOver.target ? 'border-pink-400 bg-pink-500/10' : 'border-gray-400 hover:border-pink-400'
                  } bg-white/5 backdrop-blur-md`}
                  onDrop={(e) => handleDrop(e, 'target')}
                  onDragOver={(e) => handleDragOver(e, 'target')}
                  onDragLeave={(e) => handleDragLeave(e, 'target')}
                >
                  {targetImage ? (
                    <div className="space-y-4">
                      <img 
                        src={targetImage.preview} 
                        alt="Target Image" 
                        className="w-48 h-48 object-cover rounded-lg mx-auto border-4 border-pink-400 shadow-lg"
                      />
                      <div>
                        <p className="text-xl font-semibold text-white">Target Image Ready</p>
                        <p className="text-sm text-gray-400">{getFileSizeText(targetImage)}</p>
                      </div>
                      <button 
                        onClick={() => setTargetImage(null)}
                        className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors"
                      >
                        Remove Image
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer block">
                      <div className="text-6xl mb-4">☁️</div>
                      <div className="mb-4">
                        <p className="text-xl font-semibold text-white mb-2">Upload Target Image</p>
                        <p className="text-gray-400">The image where face will be swapped</p>
                      </div>
                      <input 
                        type="file" 
                        onChange={(e) => handleImageUpload(e, 'target')} 
                        accept="image/*" 
                        className="hidden" 
                      />
                    </label>
                  )}
                </div>
              </div>

              {/* Photo Process Button */}
              <div className="text-center mb-8">
                <button
                  onClick={processPhoto}
                  disabled={!sourceImage || !targetImage || loading || serverStatus === 'offline'}
                  className="px-12 py-4 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:from-gray-600 disabled:to-gray-700 text-white font-bold rounded-xl transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed shadow-xl text-xl"
                >
                  {loading ? "🤖 Processing..." : "🚀 Swap Faces"}
                </button>
              </div>
            </>
          )}

          {/* Video Mode Interface */}
          {mode === 'video' && (
            <>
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
                      <video 
                        src={URL.createObjectURL(sourceVideo.file)}
                        className="w-full max-h-64 mx-auto rounded-lg border-4 border-blue-400 object-contain"
                        controls
                      />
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
                        className="w-48 h-48 object-cover rounded-lg mx-auto border-4 border-purple-400 shadow-lg"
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

              {/* Video Process Button */}
              <div className="text-center mb-8">
                <button
                  onClick={processVideo}
                  disabled={!sourceVideo || !targetFace || loading || serverStatus === 'offline'}
                  className="px-12 py-4 bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 disabled:from-gray-600 disabled:to-gray-700 text-white font-bold rounded-xl transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed shadow-xl text-xl"
                >
                  {loading ? "🤖 Processing..." : "🚀 Start Face Swap"}
                </button>
              </div>
            </>
          )}
          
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

          {/* Result Section */}
          {(resultVideo || resultImage) && (
            <div className="text-center mb-8">
              <h3 className="text-2xl font-bold text-white mb-4">Result</h3>
              <div className="bg-gray-800/50 rounded-lg p-6 backdrop-blur-md">
                {resultVideo && (
                  <video 
                    src={resultVideo}
                    controls 
                    className="w-full mx-auto rounded-lg shadow-2xl"
                    style={{ maxHeight: '80vh' }}
                  >
                    Your browser does not support video playback.
                  </video>
                )}
                {resultImage && (
                  <img 
                    src={resultImage}
                    alt="Face Swap Result"
                    className="w-full mx-auto rounded-lg shadow-2xl"
                    style={{ maxHeight: '80vh', objectFit: 'contain' }}
                  />
                )}
                <div className="mt-4 space-x-4">
                  <a 
                    href={resultVideo || resultImage}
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
    </div>
  );
}

export default App;