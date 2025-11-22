import React from 'react';
import { Brain, Loader2 } from 'lucide-react';

const LoadingOverlay = ({ isVisible }) => {
  if (!isVisible) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center">
      <div className="bg-white rounded-xl p-8 max-w-sm mx-4 text-center shadow-2xl">
        <div className="flex justify-center mb-4">
          <div className="bg-gradient-to-r from-primary-500 to-purple-600 p-3 rounded-full">
            <Brain className="h-8 w-8 text-white animate-pulse" />
          </div>
        </div>
        
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          AI Processing
        </h3>
        
        <p className="text-gray-600 mb-4">
          Our AI is carefully swapping faces with professional quality enhancement...
        </p>
        
        <div className="flex items-center justify-center space-x-2">
          <Loader2 className="h-5 w-5 animate-spin text-primary-600" />
          <span className="text-sm text-gray-500">Please wait</span>
        </div>
        
        <div className="mt-4 bg-gray-100 rounded-full h-2 overflow-hidden">
          <div className="bg-gradient-to-r from-primary-500 to-purple-600 h-full rounded-full animate-pulse"></div>
        </div>
      </div>
    </div>
  );
};

export default LoadingOverlay;