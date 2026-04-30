import axios from 'axios';
import { Board } from '../types';

const API_URL = 'http://localhost:5000/api/boards';

const getAuthHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
});

export const boardService = {
  getBoards: async () => {
    const response = await axios.get(API_URL, getAuthHeaders());
    return response.data;
  },
  
  getBoard: async (id: string) => {
    const response = await axios.get(`${API_URL}/${id}`, getAuthHeaders());
    return response.data;
  },
  
  createBoard: async (boardData: any) => {
    const response = await axios.post(API_URL, boardData, getAuthHeaders());
    return response.data;
  },
  
  updateBoard: async (id: string, boardData: any) => {
    const response = await axios.put(`${API_URL}/${id}`, boardData, getAuthHeaders());
    return response.data;
  },
  
  deleteBoard: async (id: string) => {
    const response = await axios.delete(`${API_URL}/${id}`, getAuthHeaders());
    return response.data;
  }
};
