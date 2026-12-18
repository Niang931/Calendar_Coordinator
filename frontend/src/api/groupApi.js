// api/groupApi.js

import api from "./axios";

export const createGroup = (data) =>
  api.post("/groups/create", data);

export const addGroupUser = (data) =>
  api.post("/groups/add-user", data);

export const joinGroup = (data) =>
  api.post("/groups/join-group", data);