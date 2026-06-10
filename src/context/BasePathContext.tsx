//@ts-nocheck
//@ts-nocheck
import React from 'react';

export const BasePathContext = React.createContext('');

export const useBasePath = () => {
  const context = React.useContext(BasePathContext);
  return context;
};