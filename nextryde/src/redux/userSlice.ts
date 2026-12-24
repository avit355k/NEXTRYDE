
import { IUserData } from "@/types/user";
import { createSlice } from "@reduxjs/toolkit";
import type { PayloadAction } from "@reduxjs/toolkit";


interface IUserState {
    userData: IUserData | null;
}

const initialState: IUserState = {
    userData: null,
};

export const userSlice = createSlice({
    name: "user",
    initialState,
    reducers: {
        setUserData: (state, action: PayloadAction<IUserData | null>) => {
            state.userData = action.payload;
        },

        clearUserData: (state) => {
            state.userData = null;
        },
    },
});

export const { setUserData ,clearUserData } = userSlice.actions;

export default userSlice.reducer;