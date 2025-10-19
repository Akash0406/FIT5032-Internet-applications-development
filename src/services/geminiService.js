import app from "@/firebase";
import { getFunctions, httpsCallable } from "firebase/functions";

const functions = getFunctions(app, "australia-southeast1");
const genaiChat = httpsCallable(functions, "genaiChat");

export async function askGemini({ text, history }) {
  const { data } = await genaiChat({ text, history });
  return data;
}
