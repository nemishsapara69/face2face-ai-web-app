import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, Image as ImageIcon, X } from 'lucide-react';
import toast from 'react-hot-toast';

const ImageUploader = ({ image, setImage, label, placeholder }) => {
  const onDrop = useCallback((acceptedFiles) => {
    const file = acceptedFiles[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast.error('File size must be less than 10MB');
        return;
      }
      
      const reader = new FileReader();
      reader.onload = () => {
        setImage({
          file: file,
          preview: reader.result,
          name: file.name
        });
      };
      reader.readAsDataURL(file);
      toast.success('Image uploaded successfully!');
    }
  }, [setImage]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'image/*': ['.jpeg', '.jpg', '.png', '.webp']
    },
    multiple: false
  });

  const removeImage = () => {
    setImage(null);
    toast.success('Image removed');
  };

  if (image) {
    return (
      <div className="relative">
        <div className="relative rounded-lg overflow-hidden border-2 border-gray-200">
          <img
            src={image.preview}
            alt="Uploaded"
            className="w-full h-64 object-cover"
          />
          <div className="absolute inset-0 bg-black bg-opacity-40 opacity-0 hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
            <button
              onClick={removeImage}
              className="bg-red-500 hover:bg-red-600 text-white p-2 rounded-full transition-colors duration-200"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
        <p className="text-sm text-gray-600 mt-2 truncate">{image.name}</p>
      </div>
    );
  }

  return (
    <div
      {...getRootProps()}
      className={`
        border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-200
        ${isDragActive 
          ? 'border-primary-400 bg-primary-50' 
          : 'border-gray-300 hover:border-primary-400 hover:bg-gray-50'
        }
      `}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center">
        <div className={`
          p-3 rounded-full mb-4 transition-colors duration-200
          ${isDragActive ? 'bg-primary-100' : 'bg-gray-100'}
        `}>
          {isDragActive ? (
            <Upload className="h-8 w-8 text-primary-600" />
          ) : (
            <ImageIcon className="h-8 w-8 text-gray-400" />
          )}
        </div>
        <p className="text-lg font-medium text-gray-700 mb-2">
          {isDragActive ? 'Drop image here' : 'Upload Image'}
        </p>
        <p className="text-sm text-gray-500 max-w-xs">
          {placeholder}
        </p>
        <p className="text-xs text-gray-400 mt-2">
          Supports: JPEG, PNG, WebP • Max size: 10MB
        </p>
      </div>
    </div>
  );
};

export default ImageUploader;