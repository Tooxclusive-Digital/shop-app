import Axios from "axios";

const axiosInstance = Axios.create({
  baseURL: process.env.EXPO_PUBLIC_BACKEND_URL,
});

export { axiosInstance };
