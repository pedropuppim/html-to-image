import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

export function useWhatsAppStatus() {
  const { api } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const checkStatus = async () => {
    try {
      const response = await api.get('/whatsapp/status');
      setIsConnected(response.data.ready || false);
    } catch (error) {
      console.error('Erro ao verificar status do WhatsApp:', error);
      setIsConnected(false);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Check status on mount
    checkStatus();

    // Check status every 10 seconds
    const interval = setInterval(() => {
      checkStatus();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  return { isConnected, isLoading, checkStatus };
}
