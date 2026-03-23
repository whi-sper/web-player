import { Lottie } from "@remotion/lottie";
import animationData from "@/player-core/lottie/logo.json";
import { AbsoluteFill, Sequence } from "remotion";
import Moveable from "react-moveable";

export const MyAnimation: React.FC = () => {
  const handleDrag = ({ target, transform }: any) => {
    target!.style.transform = transform;
  };

  const handleDragEnd = (end: any) => {
    console.log(end);
  };

  const handleClick = () => {
    console.log("点击了logo");
  };

  return (
    <Sequence from={60}>
      <div
        onClick={handleClick}
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
        }}
      >
        <Lottie
          style={{ width: 500 }}
          className="lottie"
          animationData={animationData}
          playbackRate={3}
        />
      </div>
      <Moveable
        target={".lottie"}
        draggable={true}
        onDrag={handleDrag}
        onDragEnd={handleDragEnd}
      />
    </Sequence>
  );
};
