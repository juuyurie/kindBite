import { useState, useEffect } from 'react';
import { locationService } from '../services/locationService';

export const useLocationCheck = () => {
  const [hasLocation, setHasLocation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkLocation();
  }, []);

  const checkLocation = async () => {
    try {
      const locationExists = await locationService.hasLocation();
      setHasLocation(locationExists);
    } catch (error) {
      console.error('Error checking location:', error);
      setHasLocation(false);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshLocation = () => {
    checkLocation();
  };

  return {
    hasLocation,
    isLoading,
    refreshLocation,
  };
};

export default useLocationCheck;
