//@ts-nocheck
//@ts-nocheck
import { useNavigate } from 'react-router-dom';
import { useBasePath } from '../context/BasePathContext';

export const useNavigateWithBase = () => {
  const navigate = useNavigate();
  const basePath = useBasePath();

  const navigateWithBase = (path: string, options?: any) => {
    // If path already starts with base path, use as is
    if (path.startsWith(basePath)) {
      navigate(path, options);
    } else {
      // Otherwise, prepend base path
      navigate(`${basePath}${path}`, options);
    }
  };

  return navigateWithBase;
};