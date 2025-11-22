import React from 'react';
import { Download, Eye, RotateCcw } from 'lucide-react';

const ResultDisplay = ({ resultImage, isProcessing, sourceImage, targetImage }) => {
  const downloadImage = () => {
    if (resultImage) {
      const link = document.createElement('a');
      link.href = resultImage;
      link.download = `face-swap-result-${Date.now()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  return (
    <div className="card animate-fade-in">
      <h2 className="text-2xl font-bold text-gray-900 mb-6 text-center">
        {isProcessing ? 'Processing Your Images...' : 'Face Swap Result'}
      </h2>
      
      {isProcessing ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mb-4"></div>
          <p className="text-gray-600 mb-2">AI is working its magic...</p>
          <p className="text-sm text-gray-500">This may take a few moments</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Comparison Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Source */}
            <div className="text-center">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Source Face</h3>
              <div className="relative">
                <img
                  src={sourceImage?.preview}
                  alt="Source"
                  className="w-full h-48 object-cover rounded-lg border border-gray-200"
                />
                <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs px-2 py-1 rounded">
                  Original
                </div>
              </div>
            </div>
            
            {/* Target */}
            <div className="text-center">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Target Image</h3>
              <div className="relative">
                <img
                  src={targetImage?.preview}
                  alt="Target"
                  className="w-full h-48 object-cover rounded-lg border border-gray-200"
                />
                <div className="absolute top-2 left-2 bg-gray-500 text-white text-xs px-2 py-1 rounded">
                  Target
                </div>
              </div>
            </div>
            
            {/* Result */}
            <div className="text-center">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Result</h3>
              <div className="relative">
                <img
                  src={resultImage}
                  alt="Result"
                  className="w-full h-48 object-cover rounded-lg border border-gray-200 shadow-lg"
                />
                <div className="absolute top-2 left-2 bg-green-500 text-white text-xs px-2 py-1 rounded">
                  AI Generated
                </div>
              </div>
            </div>
          </div>
          
          {/* Large Result Display */}
          <div className="text-center">
            <div className="relative inline-block">
              <img
                src={resultImage}
                alt="Face swap result"
                className="max-w-md w-full h-auto rounded-xl shadow-2xl border border-gray-200"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-xl"></div>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex justify-center space-x-4">
            <button
              onClick={downloadImage}
              className="btn-primary flex items-center space-x-2"
            >
              <Download className="h-5 w-5" />
              <span>Download Result</span>
            </button>
            
            <button
              onClick={() => window.open(resultImage, '_blank')}
              className="btn-secondary flex items-center space-x-2"
            >
              <Eye className="h-5 w-5" />
              <span>View Full Size</span>
            </button>
            
            <button
              onClick={() => window.location.reload()}
              className="btn-secondary flex items-center space-x-2"
            >
              <RotateCcw className="h-5 w-5" />
              <span>Start Over</span>
            </button>
          </div>
          
          {/* Success Message */}
          <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
            <p className="text-green-700 font-medium">
              ✨ Face swap completed successfully!
            </p>
            <p className="text-green-600 text-sm mt-1">
              Your AI-generated image is ready for download.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ResultDisplay;