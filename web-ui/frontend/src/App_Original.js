import React, { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import toast from 'react-hot-toast';
import Header from './components/Header';
import ImageUploader from './components/ImageUploader';
import ResultDisplay from './components/ResultDisplay';
import EnhancementOptions from './components/EnhancementOptions';
import LoadingOverlay from './components/LoadingOverlay';
import { faceSwapAPI } from './api';

function App() {
  const [sourceImage, setSourceImage] = useState(null);
  const [targetImage, setTargetImage] = useState(null);
  const [resultImage, setResultImage] = useState(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [enhancementModel, setEnhancementModel] = useState('gpen_bfr_512');
  const [apiHealth, setApiHealth] = useState(null);

  // Check API health on component mount
  useEffect(() => {
    checkApiHealth();
  }, []);

  const checkApiHealth = async () => {
    try {
      const health = await faceSwapAPI.healthCheck();
      setApiHealth(health);
      if (!health.face2face_available) {
        toast.error('Face2Face AI is not available. Running in demo mode.');
      }
    } catch (error) {
      console.error('API health check failed:', error);
      toast.error('Backend server is not running. Please start the API server.');
      setApiHealth({ status: 'error', face2face_available: false });
    }
  };

  const handleFaceSwap = async () => {
    if (!sourceImage || !targetImage) {
      toast.error('Please upload both source and target images');
      return;
    }

    setIsProcessing(true);
    setResultImage(null);

    try {
      toast.loading('Processing face swap...', { duration: 2000 });
      
      const result = await faceSwapAPI.swapFaces(
        sourceImage.file,
        targetImage.file,
        enhancementModel
      );

      if (result.success) {
        const resultUrl = faceSwapAPI.getResultUrl(result.result_url.split('/').pop());
        setResultImage(resultUrl);
        toast.success('Face swap completed successfully!');
      } else {
        throw new Error(result.message || 'Face swap failed');
      }
    } catch (error) {
      console.error('Face swap error:', error);
      toast.error(error.response?.data?.detail || error.message || 'Face swap failed');
      
      // Fallback to demo image for demonstration
      if (apiHealth?.status === 'error') {
        setTimeout(() => {
          setResultImage('https://via.placeholder.com/400x400/4F46E5/FFFFFF?text=Demo+Result');
          toast('Demo result shown (API not available)', { icon: '⚠️' });
        }, 2000);
      }
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <Toaster position="top-right" />
      <LoadingOverlay isVisible={isProcessing} />
      
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-7xl mx-auto">
          {/* Hero Section */}
          <div className="text-center mb-12">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              AI Face Swapping Studio
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Professional face swapping powered by advanced AI. Upload two images and watch the magic happen with state-of-the-art face enhancement technology.
            </p>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Source Image Upload */}
            <div className="card">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                <span className="bg-primary-100 text-primary-600 rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold mr-3">1</span>
                Source Face
              </h2>
              <ImageUploader
                image={sourceImage}
                setImage={setSourceImage}
                label="Upload source image (face to copy)"
                placeholder="Drag & drop or click to select the face you want to copy"
              />
            </div>

            {/* Target Image Upload */}
            <div className="card">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                <span className="bg-primary-100 text-primary-600 rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold mr-3">2</span>
                Target Image
              </h2>
              <ImageUploader
                image={targetImage}
                setImage={setTargetImage}
                label="Upload target image (where to place the face)"
                placeholder="Drag & drop or click to select the target image"
              />
            </div>

            {/* Enhancement Options */}
            <div className="card">
              <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                <span className="bg-primary-100 text-primary-600 rounded-full w-8 h-8 flex items-center justify-center text-sm font-bold mr-3">3</span>
                Enhancement
              </h2>
              <EnhancementOptions
                selectedModel={enhancementModel}
                setSelectedModel={setEnhancementModel}
              />
            </div>
          </div>

          {/* Process Button */}
          <div className="text-center mb-8">
            <button
              className="btn-primary text-lg px-12 py-4 disabled:opacity-50"
              disabled={!sourceImage || !targetImage || isProcessing}
              onClick={handleFaceSwap}
            >
              {isProcessing ? 'Processing...' : 'Swap Faces'}
            </button>
            
            {apiHealth?.status === 'error' && (
              <p className="text-sm text-red-600 mt-2">
                ⚠️ Backend server offline - demo mode only
              </p>
            )}
            
            {apiHealth?.face2face_available === false && apiHealth?.status !== 'error' && (
              <p className="text-sm text-yellow-600 mt-2">
                ⚠️ Face2Face AI not available - limited functionality
              </p>
            )}
          </div>

          {/* Result Display */}
          {(resultImage || isProcessing) && (
            <ResultDisplay
              resultImage={resultImage}
              isProcessing={isProcessing}
              sourceImage={sourceImage}
              targetImage={targetImage}
            />
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 py-8 mt-16">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-600">
            Powered by Face2Face AI Technology • Built with React & FastAPI
          </p>
        </div>
      </footer>
    </div>
  );
}

export default App;