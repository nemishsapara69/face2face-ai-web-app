import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'multipart/form-data',
  },
});

export const faceSwapAPI = {
  // Swap faces between two images
  swapFaces: async (sourceFile, targetFile, enhancementModel = 'gpen_bfr_512') => {
    const formData = new FormData();
    formData.append('source_image', sourceFile);
    formData.append('target_image', targetFile);
    formData.append('enhancement_model', enhancementModel);
    
    const response = await api.post('/swap-faces', formData);
    return response.data;
  },

  // Enhance a single face
  enhanceFace: async (imageFile, enhancementModel = 'gpen_bfr_512') => {
    const formData = new FormData();
    formData.append('image', imageFile);
    formData.append('enhancement_model', enhancementModel);
    
    const response = await api.post('/enhance-face', formData);
    return response.data;
  },

  // Get available models
  getModels: async () => {
    const response = await api.get('/models');
    return response.data;
  },

  // Health check
  healthCheck: async () => {
    const response = await api.get('/health');
    return response.data;
  },

  // Get result image URL
  getResultUrl: (filename) => {
    return `${API_BASE_URL}/results/${filename}`;
  }
};

export default faceSwapAPI;