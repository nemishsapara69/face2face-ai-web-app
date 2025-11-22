import React from 'react';
import { Settings, Sparkles } from 'lucide-react';

const EnhancementOptions = ({ selectedModel, setSelectedModel }) => {
  const models = [
    {
      id: 'none',
      name: 'No Enhancement',
      description: 'Fast processing, basic quality',
      quality: 'Basic',
      speed: 'Fastest'
    },
    {
      id: 'gpen_bfr_256',
      name: 'GPEN 256px',
      description: 'Light enhancement, good for web',
      quality: 'Good',
      speed: 'Fast'
    },
    {
      id: 'gpen_bfr_512',
      name: 'GPEN 512px',
      description: 'Balanced quality and speed',
      quality: 'High',
      speed: 'Medium'
    },
    {
      id: 'gpen_bfr_1024',
      name: 'GPEN 1024px',
      description: 'High quality enhancement',
      quality: 'Very High',
      speed: 'Slower'
    },
    {
      id: 'gfpgan_1.4',
      name: 'GFPGAN 1.4',
      description: 'Professional face restoration',
      quality: 'Professional',
      speed: 'Slow'
    }
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center space-x-2 text-sm text-gray-600 mb-4">
        <Settings className="h-4 w-4" />
        <span>Choose enhancement level</span>
      </div>
      
      <div className="space-y-2">
        {models.map((model) => (
          <div
            key={model.id}
            className={`
              p-3 rounded-lg border-2 cursor-pointer transition-all duration-200
              ${selectedModel === model.id 
                ? 'border-primary-500 bg-primary-50' 
                : 'border-gray-200 hover:border-gray-300'
              }
            `}
            onClick={() => setSelectedModel(model.id)}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2">
                  <h3 className="font-medium text-gray-900">{model.name}</h3>
                  {model.id !== 'none' && (
                    <Sparkles className="h-4 w-4 text-yellow-500" />
                  )}
                </div>
                <p className="text-sm text-gray-600 mt-1">{model.description}</p>
                <div className="flex space-x-4 mt-2">
                  <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                    Quality: {model.quality}
                  </span>
                  <span className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded">
                    Speed: {model.speed}
                  </span>
                </div>
              </div>
              <div className={`
                w-4 h-4 rounded-full border-2 mt-1
                ${selectedModel === model.id 
                  ? 'border-primary-500 bg-primary-500' 
                  : 'border-gray-300'
                }
              `}>
                {selectedModel === model.id && (
                  <div className="w-full h-full rounded-full bg-white scale-50"></div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
        <p className="text-sm text-blue-700">
          💡 <strong>Tip:</strong> Higher quality models take longer to process but provide better results.
        </p>
      </div>
    </div>
  );
};

export default EnhancementOptions;