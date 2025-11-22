import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import './App.css';

const API_BASE_URL = 'http://localhost:8000';

function App() {
  const [sourceImage, setSourceImage] = useState(null);
  const [targetImage, setTargetImage] = useState(null);
  const [resultImage, setResultImage] = useState(null);
  const [enhancementModel, setEnhancementModel] = useState('gpen_bfr_512');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [message, setMessage] = useState('');
  const [serverStatus, setServerStatus] = useState('checking');
  const [dragOver, setDragOver] = useState({ source: false, target: false });
  
  // Real-time video states
  const [isVideoMode, setIsVideoMode] = useState(false);
  const [isStreamActive, setIsStreamActive] = useState(false);
  const [videoStream, setVideoStream] = useState(null);
  const [processedFrameUrl, setProcessedFrameUrl] = useState(null);
  const [videoProcessing, setVideoProcessing] = useState(false);
  const [fps, setFps] = useState(0);
  const [videoFile, setVideoFile] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  
  // Refs for video elements
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);
  const fpsCounterRef = useRef(0);
  const lastFrameTimeRef = useRef(0);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);

  // Available enhancement models
  const enhancementModels = [
    { id: 'gpen_bfr_512', name: 'GPEN BFR 512', description: 'Balanced quality and speed', icon: '⚡' },
    { id: 'gpen_bfr_1024', name: 'GPEN BFR 1024', description: 'Maximum quality (slower)', icon: '💎' },
    { id: 'gpen_bfr_256', name: 'GPEN BFR 256', description: 'Fast processing (Real-time)', icon: '🚀' },
    { id: 'gfpgan_1.4', name: 'GFPGAN 1.4', description: 'Alternative enhancement', icon: '🎭' },
    { id: 'none', name: 'No Enhancement', description: 'Skip enhancement (Fastest)', icon: '⚪' }
  ];

  // Real-time video models (optimized for speed)
  const realtimeModels = [
    { id: 'none', name: 'No Enhancement', description: 'Fastest processing', icon: '⚪' },
    { id: 'gpen_bfr_256', name: 'GPEN BFR 256', description: 'Fast with enhancement', icon: '🚀' }
  ];

  // Check server status on component mount
  useEffect(() => {
    checkServerStatus();
  }, []);

  const checkServerStatus = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/health`);
      setServerStatus(response.data.face2face_available ? 'online' : 'limited');
    } catch (error) {
      setServerStatus('offline');
    }
  };

  // Simulate loading progress
  useEffect(() => {
    if (loading) {
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) return prev;
          return prev + Math.random() * 15;
        });
      }, 200);
      return () => clearInterval(interval);
    } else {
      setProgress(0);
    }
  }, [loading]);

  const handleImageUpload = (e, type) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (type === 'source') {
          setSourceImage({ file, preview: e.target.result });
        } else {
          setTargetImage({ file, preview: e.target.result });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e, type) => {
    e.preventDefault();
    setDragOver({ source: false, target: false });
    
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (type === 'source') {
          setSourceImage({ file, preview: e.target.result });
        } else {
          setTargetImage({ file, preview: e.target.result });
        }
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

  const swapFaces = async () => {
    if (!sourceImage || !targetImage) {
      setMessage('Please upload both source and target images');
      return;
    }

    setLoading(true);
    setMessage('Processing face swap with AI...');
    setResultImage(null);

    try {
      const formData = new FormData();
      formData.append('source_image', sourceImage.file);
      formData.append('target_image', targetImage.file);
      formData.append('enhancement_model', enhancementModel);

      const response = await axios.post(`${API_BASE_URL}/swap-faces`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setProgress(100);
      setTimeout(() => {
        setResultImage(`${API_BASE_URL}${response.data.result_url}`);
        setMessage('✨ Face swap completed successfully!');
        setLoading(false);
      }, 500);

    } catch (error) {
      setLoading(false);
      setMessage(error.response?.data?.detail || '❌ Face swap failed. Please try again.');
    }
  };

  const resetAll = () => {
    setSourceImage(null);
    setTargetImage(null);
    setResultImage(null);
    setMessage('');
    setProgress(0);
    
    // Reset video states
    setIsVideoMode(false);
    setVideoFile(null);
    stopVideoStream();
  };

  // Real-time video processing functions
  const startWebcam = async () => {
    try {
      if (!sourceImage) {
        setMessage('⚠️ Please upload a source face image first');
        return;
      }

      setMessage('🎥 Starting webcam...');
      
      // Request webcam access with better constraints
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
          frameRate: { ideal: 30 }
        },
        audio: false 
      });
      
      console.log('Webcam stream obtained:', stream);
      
      setVideoStream(stream);
      setIsStreamActive(true);
      streamRef.current = stream;
      
      // Wait for video element to be ready
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        
        // Add event listeners for video
        videoRef.current.onloadedmetadata = () => {
          console.log('Video metadata loaded');
          videoRef.current.play().then(() => {
            console.log('Video playing');
            // Start frame processing after video is playing
            startFrameProcessing();
            setMessage('🎥 Webcam started - Real-time face swap active!');
          }).catch(err => {
            console.error('Error playing video:', err);
            setMessage('❌ Error starting video playback');
          });
        };
        
        videoRef.current.onerror = (err) => {
          console.error('Video element error:', err);
          setMessage('❌ Video element error');
        };
      }
      
    } catch (error) {
      console.error('Error accessing webcam:', error);
      
      if (error.name === 'NotAllowedError') {
        setMessage('❌ Webcam access denied. Please allow camera permissions and try again.');
      } else if (error.name === 'NotFoundError') {
        setMessage('❌ No webcam found. Please connect a camera and try again.');
      } else if (error.name === 'NotReadableError') {
        setMessage('❌ Webcam is already in use by another application.');
      } else {
        setMessage(`❌ Webcam error: ${error.message}`);
      }
      
      // Reset states on error
      setIsStreamActive(false);
      setVideoStream(null);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        streamRef.current = null;
      }
    }
  };

  const stopVideoStream = () => {
    console.log('Stopping video stream');
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        console.log('Stopping track:', track.kind);
        track.stop();
      });
      streamRef.current = null;
    }
    
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
    
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    
    setVideoStream(null);
    setIsStreamActive(false);
    setProcessedFrameUrl(null);
    setVideoProcessing(false);
    setFps(0);
    fpsCounterRef.current = 0;
    
    setMessage('⏹️ Webcam stopped');
  };

  const startFrameProcessing = () => {
    if (!sourceImage) return;
    
    intervalRef.current = setInterval(async () => {
      if (videoRef.current && canvasRef.current && !videoProcessing) {
        await processCurrentFrame();
      }
    }, 100); // Process every 100ms for ~10 FPS

    // FPS Counter
    setInterval(() => {
      setFps(fpsCounterRef.current);
      fpsCounterRef.current = 0;
    }, 1000);
  };

  const processCurrentFrame = async () => {
    if (!videoRef.current || !canvasRef.current || !sourceImage || videoProcessing) return;
    
    setVideoProcessing(true);
    const startTime = performance.now();
    
    try {
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      canvas.width = videoRef.current.videoWidth || 640;
      canvas.height = videoRef.current.videoHeight || 480;
      
      // Draw current video frame to canvas
      context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      
      // Convert to base64
      const frameData = canvas.toDataURL('image/jpeg', 0.8);
      
      // Send to API for processing
      const formData = new FormData();
      formData.append('source_image', sourceImage.file);
      formData.append('frame_data', frameData);
      formData.append('enhancement_model', enhancementModel === 'gpen_bfr_512' ? 'gpen_bfr_256' : enhancementModel);
      
      const response = await axios.post(`${API_BASE_URL}/process-frame`, formData);
      
      if (response.data.success) {
        setProcessedFrameUrl(response.data.frame_data);
        fpsCounterRef.current++;
        
        // Calculate processing time
        const processingTime = performance.now() - startTime;
        lastFrameTimeRef.current = processingTime;
      }
      
    } catch (error) {
      console.error('Frame processing error:', error);
    } finally {
      setVideoProcessing(false);
    }
  };

  const handleVideoUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type.startsWith('video/')) {
      setVideoFile({ file, name: file.name });
      setMessage('📹 Video uploaded! Ready for processing.');
    }
  };

  const processVideo = async () => {
    if (!sourceImage || !videoFile) {
      setMessage('Please upload both source face and target video');
      return;
    }

    setLoading(true);
    setMessage('Processing video face swap... This may take several minutes.');
    setResultImage(null);

    try {
      const formData = new FormData();
      formData.append('source_image', sourceImage.file);
      formData.append('target_video', videoFile.file);
      formData.append('enhancement_model', enhancementModel);
      formData.append('include_audio', 'true');

      const response = await axios.post(`${API_BASE_URL}/swap-video`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 300000 // 5 minute timeout for video processing
      });

      setProgress(100);
      setTimeout(() => {
        setResultImage(`${API_BASE_URL}${response.data.result_url}`);
        setMessage('✨ Video face swap completed successfully!');
        setLoading(false);
      }, 500);

    } catch (error) {
      setLoading(false);
      setMessage(error.response?.data?.detail || '❌ Video processing failed. Please try again.');
    }
  };

  // Video recording functions
  const startRecording = () => {
    if (!isStreamActive || !processedFrameUrl) {
      setMessage('Please start webcam and ensure face swap is working first');
      return;
    }

    try {
      const canvas = canvasRef.current;
      const stream = canvas.captureStream(30); // 30 FPS recording
      
      mediaRecorderRef.current = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9'
      });
      
      recordedChunksRef.current = [];
      
      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };
      
      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: 'video/webm'
        });
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `face_swap_recording_${new Date().getTime()}.webm`;
        a.click();
        
        URL.revokeObjectURL(url);
        setMessage('✅ Recording saved successfully!');
      };
      
      mediaRecorderRef.current.start();
      setIsRecording(true);
      setMessage('🔴 Recording started...');
      
    } catch (error) {
      console.error('Recording error:', error);
      setMessage('❌ Failed to start recording. Please try again.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setMessage('⏹️ Recording stopped. Saving file...');
    }
  };

  const getStatusColor = () => {
    switch (serverStatus) {
      case 'online': return 'text-green-400';
      case 'limited': return 'text-yellow-400';
      case 'offline': return 'text-red-400';
      default: return 'text-gray-400';
    }
  };

  const getStatusText = () => {
    switch (serverStatus) {
      case 'online': return '🟢 Face2Face AI Ready';
      case 'limited': return '🟡 Limited Functionality';
      case 'offline': return '🔴 Server Offline';
      default: return '🟡 Checking Status...';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-white relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -inset-10 opacity-50">
          <div className="absolute top-0 -left-4 w-72 h-72 bg-purple-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
          <div className="absolute top-0 -right-4 w-72 h-72 bg-yellow-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
          <div className="absolute -bottom-8 left-20 w-72 h-72 bg-pink-300 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
        </div>
      </div>

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center space-x-4 mb-6">
            <div className="w-16 h-16 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-2xl">
              <span className="text-3xl">🎭</span>
            </div>
            <div>
              <h1 className="text-5xl md:text-7xl font-bold bg-gradient-to-r from-purple-400 via-pink-400 to-yellow-400 bg-clip-text text-transparent">
                Face2Face AI
              </h1>
              <p className="text-xl md:text-2xl text-gray-300 mt-2">
                Professional AI-Powered Face Swapping Technology
              </p>
            </div>
          </div>
          
          {/* Server Status */}
          <div className="inline-flex items-center space-x-3 px-6 py-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20">
            <div className={`w-3 h-3 rounded-full ${serverStatus === 'online' ? 'bg-green-400 animate-pulse' : serverStatus === 'limited' ? 'bg-yellow-400' : 'bg-red-400'}`}></div>
            <span className={`text-sm font-medium ${getStatusColor()}`}>{getStatusText()}</span>
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="flex justify-center mb-8">
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-2 border border-white/20 shadow-2xl">
            <div className="flex space-x-2">
              <button
                onClick={() => {setIsVideoMode(false); stopVideoStream();}}
                className={`px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
                  !isVideoMode 
                    ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg transform scale-105' 
                    : 'text-gray-300 hover:text-white hover:bg-white/10'
                }`}
              >
                📸 Image Mode
              </button>
              <button
                onClick={() => setIsVideoMode(true)}
                className={`px-6 py-3 rounded-xl font-medium transition-all duration-300 ${
                  isVideoMode 
                    ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white shadow-lg transform scale-105' 
                    : 'text-gray-300 hover:text-white hover:bg-white/10'
                }`}
              >
                🎥 Video Mode
              </button>
            </div>
          </div>
        </div>

        {/* Video Mode UI */}
        {isVideoMode && (
          <div className="max-w-7xl mx-auto mb-8">
            
            {/* Video Mode Instructions */}
            <div className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 backdrop-blur-md rounded-2xl p-6 mb-8 border border-blue-500/30 shadow-xl">
              <h3 className="text-2xl font-bold mb-4 text-center text-blue-300">📋 Video Mode Instructions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div className="space-y-3">
                  <h4 className="font-bold text-purple-300">🎯 Step 1: Source Face (Required)</h4>
                  <p className="text-gray-300">Upload an image of the face you want to apply to the video. This is the same as in Image Mode - use the "👤 Source Face" upload area above.</p>
                  <div className={`px-3 py-2 rounded-lg text-center ${sourceImage ? 'bg-green-500/20 text-green-300' : 'bg-red-500/20 text-red-300'}`}>
                    {sourceImage ? '✅ Source face uploaded!' : '❌ Please upload source face first'}
                  </div>
                </div>
                <div className="space-y-3">
                  <h4 className="font-bold text-blue-300">🎥 Step 2: Choose Video Method</h4>
                  <div className="space-y-2">
                    <p className="text-gray-300"><strong>Real-time:</strong> Use your webcam for live face swapping</p>
                    <p className="text-gray-300"><strong>Video File:</strong> Upload a video file for processing</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Real-time Video Processing */}
            <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 mb-8 border border-white/20 shadow-2xl">
              <h3 className="text-3xl font-bold mb-6 text-center bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                🎥 Real-time Webcam Face Swap
              </h3>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Webcam Feed */}
                <div className="space-y-4">
                  <h4 className="text-xl font-bold text-center text-blue-300">📹 Your Webcam (Target)</h4>
                  <div className="relative bg-black rounded-2xl overflow-hidden shadow-2xl aspect-video">
                    {isStreamActive ? (
                      <>
                        <video
                          ref={videoRef}
                          autoPlay
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute top-4 left-4 bg-red-500 text-white px-3 py-1 rounded-full text-sm font-medium animate-pulse">
                          🔴 LIVE • {fps} FPS
                        </div>
                        <div className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-sm">
                          {videoProcessing ? '⚡ Processing...' : '✅ Ready'}
                        </div>
                        <div className="absolute bottom-4 left-4 bg-blue-500/80 text-white px-3 py-1 rounded-full text-sm">
                          Original Feed
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-gray-400">
                        <div className="w-20 h-20 bg-blue-500/20 rounded-full flex items-center justify-center mb-4">
                          <span className="text-3xl">📹</span>
                        </div>
                        <p className="text-lg font-medium">Webcam Preview</p>
                        <p className="text-sm text-center px-4">Your webcam feed will appear here.<br/>The AI will detect faces and apply the source face to them.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Processed Result */}
                <div className="space-y-4">
                  <h4 className="text-xl font-bold text-center text-purple-300">✨ Face Swapped Result</h4>
                  <div className="relative bg-black rounded-2xl overflow-hidden shadow-2xl aspect-video">
                    {processedFrameUrl ? (
                      <>
                        <img 
                          src={processedFrameUrl} 
                          alt="Processed frame" 
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute bottom-4 left-4 bg-purple-500 text-white px-3 py-1 rounded-full text-sm font-medium">
                          🤖 AI Face Swapped
                        </div>
                        <div className="absolute top-4 right-4 bg-green-500 text-white px-3 py-1 rounded-full text-sm">
                          ✅ Processing Active
                        </div>
                      </>
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-gray-400">
                        <div className="w-20 h-20 bg-purple-500/20 rounded-full flex items-center justify-center mb-4">
                          <span className="text-3xl">✨</span>
                        </div>
                        <p className="text-lg font-medium">AI Result</p>
                        <p className="text-sm text-center px-4">Face swapped video will appear here.<br/>The source face will be applied to detected faces.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Video Controls */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mt-8">
                {!isStreamActive ? (
                  <button
                    onClick={startWebcam}
                    disabled={!sourceImage || loading}
                    className="px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 disabled:from-gray-600 disabled:to-gray-700 text-white font-bold rounded-2xl transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed shadow-xl disabled:opacity-50"
                  >
                    🎥 Start Webcam
                  </button>
                ) : (
                  <>
                    <button
                      onClick={stopVideoStream}
                      className="px-8 py-4 bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 text-white font-bold rounded-2xl transition-all duration-300 transform hover:scale-105 shadow-xl"
                    >
                      ⏹️ Stop Stream
                    </button>
                    
                    {/* Recording Controls */}
                    {processedFrameUrl && (
                      !isRecording ? (
                        <button
                          onClick={startRecording}
                          className="px-6 py-4 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white font-medium rounded-2xl transition-all duration-300 transform hover:scale-105 shadow-xl"
                        >
                          🎬 Start Recording
                        </button>
                      ) : (
                        <button
                          onClick={stopRecording}
                          className="px-6 py-4 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-medium rounded-2xl transition-all duration-300 transform hover:scale-105 shadow-xl animate-pulse"
                        >
                          ⏹️ Stop Recording
                        </button>
                      )
                    )}
                  </>
                )}
                
                {/* Enhancement Model for Real-time */}
                <div className="flex items-center space-x-3">
                  <span className="text-white font-medium">Speed:</span>
                  <select
                    value={enhancementModel}
                    onChange={(e) => setEnhancementModel(e.target.value)}
                    className="bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent backdrop-blur-md"
                  >
                    {realtimeModels.map((model) => (
                      <option key={model.id} value={model.id} className="bg-gray-800">
                        {model.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!sourceImage && (
                <div className="mt-6 p-4 bg-yellow-500/20 border border-yellow-500/50 rounded-xl text-yellow-300 text-center">
                  ⚠️ Please upload a source face image first to enable real-time processing
                </div>
              )}
            </div>
                          🎬 Start Recording
                        </button>
                      ) : (
                        <button
                          onClick={stopRecording}
                          className="px-6 py-4 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-medium rounded-2xl transition-all duration-300 transform hover:scale-105 shadow-xl animate-pulse"
                        >
                          ⏹️ Stop Recording
                        </button>
                      )
                    )}
                  </>
                )}
                
                {/* Enhancement Model for Real-time */}
                <div className="flex items-center space-x-3">
                  <span className="text-white font-medium">Speed:</span>
                  <select
                    value={enhancementModel}
                    onChange={(e) => setEnhancementModel(e.target.value)}
                    className="bg-white/10 border border-white/20 rounded-xl px-4 py-2 text-white focus:ring-2 focus:ring-purple-500 focus:border-transparent backdrop-blur-md"
                  >
                    {realtimeModels.map((model) => (
                      <option key={model.id} value={model.id} className="bg-gray-800">
                        {model.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {!sourceImage && (
                <div className="mt-6 p-4 bg-yellow-500/20 border border-yellow-500/50 rounded-xl text-yellow-300 text-center">
                  ⚠️ Please upload a source face image first to enable real-time processing
                </div>
              )}
            </div>

            {/* Video File Processing */}
            <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20 shadow-2xl">
              <h3 className="text-3xl font-bold mb-6 text-center bg-gradient-to-r from-green-400 to-blue-400 bg-clip-text text-transparent">
                📹 Video File Face Swap
              </h3>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* Video Upload */}
                <div className="space-y-4">
                  <h4 className="text-xl font-bold text-center text-green-300">Upload Video</h4>
                  <div className="relative">
                    {videoFile ? (
                      <div className="p-6 bg-green-500/20 border-2 border-green-500/50 rounded-2xl text-center">
                        <div className="text-4xl mb-3">🎬</div>
                        <p className="text-green-300 font-medium">{videoFile.name}</p>
                        <p className="text-sm text-gray-400 mt-2">Video ready for processing</p>
                        <button
                          onClick={() => setVideoFile(null)}
                          className="mt-4 px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-xl text-sm transition-all duration-200"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <label className="block p-8 border-2 border-dashed border-gray-600 hover:border-green-500 rounded-2xl cursor-pointer transition-all duration-300 hover:bg-white/5">
                        <div className="text-center">
                          <div className="text-4xl mb-4">🎬</div>
                          <p className="text-lg font-medium text-green-300 mb-2">Upload Video File</p>
                          <p className="text-sm text-gray-400">MP4, AVI, MOV supported</p>
                        </div>
                        <input
                          type="file"
                          onChange={handleVideoUpload}
                          accept="video/*"
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                </div>

                {/* Processing Info */}
                <div className="space-y-4">
                  <h4 className="text-xl font-bold text-center text-blue-300">Processing Info</h4>
                  <div className="p-6 bg-blue-500/10 border border-blue-500/30 rounded-2xl">
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-400">Source Face:</span>
                        <span className={sourceImage ? "text-green-400" : "text-red-400"}>
                          {sourceImage ? "✅ Ready" : "❌ Missing"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Target Video:</span>
                        <span className={videoFile ? "text-green-400" : "text-red-400"}>
                          {videoFile ? "✅ Ready" : "❌ Missing"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">Enhancement:</span>
                        <span className="text-blue-400">{enhancementModels.find(m => m.id === enhancementModel)?.name}</span>
                      </div>
                      <div className="border-t border-blue-500/30 pt-3 mt-3">
                        <p className="text-gray-300 text-xs leading-relaxed">
                          💡 Video processing can take several minutes depending on video length and quality settings.
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={processVideo}
                    disabled={!sourceImage || !videoFile || loading}
                    className="w-full px-6 py-4 bg-gradient-to-r from-green-500 to-blue-500 hover:from-green-600 hover:to-blue-600 disabled:from-gray-600 disabled:to-gray-700 text-white font-bold rounded-2xl transition-all duration-300 transform hover:scale-105 disabled:scale-100 disabled:cursor-not-allowed shadow-xl disabled:opacity-50"
                  >
                    {loading ? "🤖 Processing Video..." : "🚀 Process Video"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Hidden canvas for frame processing */}
        <canvas ref={canvasRef} style={{ display: 'none' }} />

        {/* Image Mode UI */}
        {!isVideoMode && (
          <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            
            {/* Source Image Upload */}
            <div className="space-y-4">
              <h3 className="text-2xl font-bold text-center bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
                👤 Source Face
              </h3>
              <div 
                className={`relative group h-96 border-2 border-dashed rounded-3xl transition-all duration-300 ${
                  dragOver.source ? 'border-purple-400 bg-purple-500/20 scale-105' : 'border-gray-600 hover:border-purple-500'
                } bg-white/5 backdrop-blur-md overflow-hidden shadow-2xl`}
                onDrop={(e) => handleDrop(e, 'source')}
                onDragOver={(e) => handleDragOver(e, 'source')}
                onDragLeave={(e) => handleDragLeave(e, 'source')}
              >
                {sourceImage ? (
                  <div className="relative h-full">
                    <img src={sourceImage.preview} alt="Source" className="w-full h-full object-cover rounded-3xl" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent rounded-3xl"></div>
                    <button 
                      onClick={() => setSourceImage(null)}
                      className="absolute top-4 right-4 w-10 h-10 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center transition-all duration-200 transform hover:scale-110 shadow-lg"
                    >
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="text-white font-medium">Source Face Ready ✅</p>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-full cursor-pointer group-hover:scale-105 transition-transform duration-200">
                    <div className="w-20 h-20 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center mb-6 shadow-2xl">
                      <span className="text-3xl">📸</span>
                    </div>
                    <p className="text-xl font-bold text-purple-300 mb-3">Upload Source Face</p>
                    <p className="text-sm text-gray-400 text-center px-6 leading-relaxed">
                      Drag & drop or click to select<br/>
                      the face you want to apply
                    </p>
                    <div className="mt-4 px-4 py-2 bg-purple-500/20 rounded-full text-purple-300 text-xs">
                      JPG, PNG, WebP supported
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
            <div className="space-y-4">
              <h3 className="text-2xl font-bold text-center bg-gradient-to-r from-pink-400 to-yellow-400 bg-clip-text text-transparent">
                🖼️ Target Image
              </h3>
              <div 
                className={`relative group h-96 border-2 border-dashed rounded-3xl transition-all duration-300 ${
                  dragOver.target ? 'border-pink-400 bg-pink-500/20 scale-105' : 'border-gray-600 hover:border-pink-500'
                } bg-white/5 backdrop-blur-md overflow-hidden shadow-2xl`}
                onDrop={(e) => handleDrop(e, 'target')}
                onDragOver={(e) => handleDragOver(e, 'target')}
                onDragLeave={(e) => handleDragLeave(e, 'target')}
              >
                {targetImage ? (
                  <div className="relative h-full">
                    <img src={targetImage.preview} alt="Target" className="w-full h-full object-cover rounded-3xl" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent rounded-3xl"></div>
                    <button 
                      onClick={() => setTargetImage(null)}
                      className="absolute top-4 right-4 w-10 h-10 bg-red-500 hover:bg-red-600 rounded-full flex items-center justify-center transition-all duration-200 transform hover:scale-110 shadow-lg"
                    >
                      <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                    <div className="absolute bottom-4 left-4 right-4">
                      <p className="text-white font-medium">Target Image Ready ✅</p>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-full cursor-pointer group-hover:scale-105 transition-transform duration-200">
                    <div className="w-20 h-20 bg-gradient-to-r from-pink-500 to-yellow-500 rounded-full flex items-center justify-center mb-6 shadow-2xl">
                      <span className="text-3xl">🎨</span>
                    </div>
                    <p className="text-xl font-bold text-pink-300 mb-3">Upload Target Image</p>
                    <p className="text-sm text-gray-400 text-center px-6 leading-relaxed">
                      Drag & drop or click to select<br/>
                      the image to modify
                    </p>
                    <div className="mt-4 px-4 py-2 bg-pink-500/20 rounded-full text-pink-300 text-xs">
                      JPG, PNG, WebP supported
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

            {/* Result Display */}
            <div className="space-y-4">
              <h3 className="text-2xl font-bold text-center bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent">
                ✨ AI Result
              </h3>
              <div className="relative h-96 border-2 border-gray-600 rounded-3xl bg-white/5 backdrop-blur-md overflow-hidden shadow-2xl">
                {loading ? (
                  <div className="flex flex-col items-center justify-center h-full space-y-6">
                    <div className="relative">
                      <div className="w-24 h-24 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin"></div>
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="text-lg font-bold text-purple-300">{Math.round(progress)}%</span>
                      </div>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-bold text-purple-300 animate-pulse mb-2">🤖 AI Processing...</p>
                      <p className="text-sm text-gray-400">This may take a few moments</p>
                    </div>
                    <div className="w-48 bg-gray-700 rounded-full h-2 overflow-hidden">
                      <div 
                        className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300 ease-out"
                        style={{ width: `${progress}%` }}
                      ></div>
                    </div>
                  </div>
                ) : resultImage ? (
                  <div className="relative h-full group">
                    <img src={resultImage} alt="Result" className="w-full h-full object-cover rounded-3xl" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-200"></div>
                    <div className="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <div className="flex space-x-3">
                        <a 
                          href={resultImage} 
                          download="face_swap_result.jpg"
                          className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 text-white py-3 px-4 rounded-xl flex items-center justify-center space-x-2 transition-all duration-200 transform hover:scale-105 font-medium shadow-lg"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <span>Download</span>
                        </a>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full">
                    <div className="w-20 h-20 bg-gradient-to-r from-yellow-500 to-orange-500 rounded-full flex items-center justify-center mb-6 opacity-50 shadow-xl">
                      <span className="text-3xl">⚡</span>
                    </div>
                    <p className="text-xl font-bold text-gray-400 mb-2">Your Amazing Result</p>
                    <p className="text-sm text-gray-500 text-center">Will appear here after processing</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Enhancement Options */}
          <div className="bg-white/10 backdrop-blur-md rounded-3xl p-8 mb-8 border border-white/20 shadow-2xl">
            <h3 className="text-2xl font-bold mb-6 text-center bg-gradient-to-r from-purple-400 to-pink-400 bg-clip-text text-transparent">
              🚀 AI Enhancement Models
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {enhancementModels.map((model) => (
                <div 
                  key={model.id}
                  className={`relative p-6 rounded-2xl border-2 cursor-pointer transition-all duration-300 transform hover:scale-105 ${
                    enhancementModel === model.id 
                      ? 'border-purple-500 bg-purple-500/20 shadow-xl shadow-purple-500/25' 
                      : 'border-gray-600 bg-white/5 hover:border-purple-400 hover:bg-white/10'
                  }`}
                  onClick={() => setEnhancementModel(model.id)}
                >
                  {enhancementModel === model.id && (
                    <div className="absolute -top-3 -right-3 w-8 h-8 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center shadow-lg">
                      <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  )}
                  <div className="text-center">
                    <div className="text-3xl mb-3">{model.icon}</div>
                    <h4 className="font-bold text-white mb-2">{model.name}</h4>
                    <p className="text-xs text-gray-400 leading-relaxed">{model.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mb-8">
            <button 
              onClick={swapFaces}
              disabled={!sourceImage || !targetImage || loading || serverStatus === 'offline'}
              className="group relative px-12 py-4 bg-gradient-to-r from-purple-600 via-pink-600 to-yellow-600 hover:from-purple-700 hover:via-pink-700 hover:to-yellow-700 disabled:from-gray-600 disabled:to-gray-700 text-white font-bold text-lg rounded-2xl transition-all duration-300 transform hover:scale-110 disabled:scale-100 disabled:cursor-not-allowed shadow-2xl disabled:opacity-50"
            >
              <span className="relative z-10 flex items-center space-x-3">
                <span className="text-2xl">🎭</span>
                <span>{loading ? 'AI Processing...' : '✨ Swap Faces'}</span>
              </span>
              {!loading && (
                <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-purple-600 via-pink-600 to-yellow-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-xl scale-110"></div>
              )}
            </button>
            
            <button 
              onClick={resetAll}
              className="px-8 py-4 bg-white/10 hover:bg-white/20 text-white font-medium rounded-2xl transition-all duration-200 border border-white/20 backdrop-blur-md hover:scale-105"
            >
              🔄 Reset All
            </button>
          </div>

          {/* Message Display */}
          {message && (
            <div className={`p-6 rounded-2xl text-center font-medium text-lg backdrop-blur-md border ${
              message.includes('successfully') || message.includes('✨')
                ? 'bg-green-500/20 text-green-300 border-green-500/50'
                : message.includes('failed') || message.includes('❌')
                ? 'bg-red-500/20 text-red-300 border-red-500/50'
                : 'bg-blue-500/20 text-blue-300 border-blue-500/50'
            }`}>
              {message}
            </div>
          )}
          </div>
        )}

        {/* Footer */}
        <div className="text-center mt-16 text-gray-400">
          <p className="text-sm">
            Powered by Face2Face AI Technology • Professional Face Swapping with Enhancement Models
          </p>
        </div>
      </div>
    </div>
  );
}

export default App;