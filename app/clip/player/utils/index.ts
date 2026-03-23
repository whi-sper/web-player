import { PlayerOption } from "../stage";
import FFManager from "./ffmpegManager";

export const writeFileVideo = async (
  video: PlayerOption,
  ffmpeg: FFManager
) => {
  const { name, src, width, height } = video;
  const format = src.split(".").pop()!;
  const videoName = `${name}.${format}`;
  // 写文件
  await ffmpeg.writeFile(ffmpeg.pathConfig.resourcePath, videoName, src);
  // 分离音频
  await ffmpeg.splitAudio(name, format);
  console.time('genFrame start')
  // 视频抽帧
  await ffmpeg.genFrame(name, format, {
    w: width,
    h: height,
  });
  console.timeEnd('genFrame start')
};

export function isVideo(type: string) {
  return type === "video";
}

