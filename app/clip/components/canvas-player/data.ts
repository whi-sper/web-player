import { v4 as uuidv4 } from "uuid";
import { PlayerOption } from "../../player/stage";
export const videoData: PlayerOption[] = [
  // {
  //   id: uuidv4(),
  //   name: "bigbuckbunny",
  //   type: "video",
  //   // 10s 60fps
  //   // src: "https://xy-ai-video.oss-cn-hangzhou.aliyuncs.com/asset/Big_Buck_Bunny.mp4", // 低质量视频
  //   src: "https://xy-ai-video.oss-cn-hangzhou.aliyuncs.com/asset/Sintel-20s.mp4",
  //   width: 1280,
  //   height: 546,
  //   startTime: 0,
  //   duration: 21,
  // },
  {
    id: uuidv4(),
    name: "TearsOfSteel",
    type: "video",
    // 10s 60fps
    // src: "https://xy-ai-video.oss-cn-hangzhou.aliyuncs.com/asset/Big_Buck_Bunny.mp4", // 低质量视频
    src: "https://xy-ai-video.oss-cn-hangzhou.aliyuncs.com/asset/TearsOfSteel-10s.mp4",
    width: 1280,
    height: 534,
    startTime: 0,
    duration: 10,
  },
];
