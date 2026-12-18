// api/authApi.js

import api from "./axios";

export const register = (data) =>
  api.post("/user/register", data);

export const login = (data) =>
  api.post("/user/login", data);