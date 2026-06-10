//@ts-nocheck
//@ts-nocheck
import axios from "axios";
import { SERVER_URL } from "./constants";
import { setShowAuthError } from "../features/reducers/authReducers/authSlice";
// import { store } from "../features/store";
import { decryptData } from "./encrypt-utils";

let store: any;

export const injectStore = (_store: any) => {
  store = _store;
};

const apiCall = axios.create({
  baseURL: SERVER_URL,
  timeout: 60000,
});

apiCall.interceptors.request.use(
  (config) => {
    // const token = decryptData(localStorage.getItem("token"));
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`;
    // }
    const encryptedToken = localStorage.getItem("token");
    const token = encryptedToken ? decryptData(encryptedToken) : null;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    console.log("[API][Request]", {
      method: config.method,
      url: config.url,
      baseURL: config.baseURL,
      params: config.params,
      data: config.data,
    });

    return config;
  },
  (error) => {
    console.error("[API][Request Error]", error);
    return Promise.reject(error);
  }
);

apiCall.interceptors.response.use(
  (response) => {
    console.log("[API][Response]", {
      status: response.status,
      data: response.data,
      url: response.config.url,
    });
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      if (store) {
        store.dispatch(setShowAuthError(true));
      }
    }
    console.error("[API][Error]", {
      method: error.config?.method,
      url: error.config?.url,
      status: error.response?.status,
      data: error.response?.data,
    });
    return Promise.reject(error);
  }
);

export default apiCall;
