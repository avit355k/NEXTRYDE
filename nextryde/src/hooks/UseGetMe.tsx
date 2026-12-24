"use client";

import axios from "axios";
import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { setUserData } from "@/redux/userSlice";

export default function UseGetMe(enabled: boolean) {
  const dispatch = useDispatch();

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const getMe = async () => {
      try {
        const { data } = await axios.get("/api/user/me");

        console.log("Current user:", data);

        dispatch(setUserData(data));
      } catch (error) {
        console.error("Failed to get current user:", error);
      }
    };

    getMe();
  }, [enabled, dispatch]);

  return null;
}