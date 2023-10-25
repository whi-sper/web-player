import { v4 as uuidv4 } from "uuid";
import { PlayerOption } from "../../player/stage";
export const videoData: PlayerOption[] = [
  {
    id: uuidv4(),
    name: "bigbuckbunny",
    type: "video",
    src: "https://xy-ai-video.oss-cn-hangzhou.aliyuncs.com/asset/Big_Buck_Bunny.mp4",
    width: 1920,
    height: 1080,
  },
];
