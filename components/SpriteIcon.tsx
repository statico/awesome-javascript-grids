import { FrameworkIcons } from "@/lib/frameworks";
import {
  FaArrowCircleUp,
  FaAward,
  FaCheckCircle,
  FaDollarSign,
  FaInfoCircle,
  FaTimesCircle,
  FaUsers,
  FaWrench,
} from "react-icons/fa";
import {
  GoDatabase,
  GoIssueOpened,
  GoLaw,
  GoPackage,
  GoRepoForked,
  GoStar,
} from "react-icons/go";
import { IoMdDownload } from "react-icons/io";

//
// The home page shows thousands of icons but only a few distinct ones. Inlining
// each of them made up two thirds of the HTML, so draw each once in IconSprite
// and refer to it everywhere else.
//

const Icons = {
  ...FrameworkIcons,
  award: FaAward,
  check: FaCheckCircle,
  database: GoDatabase,
  dollar: FaDollarSign,
  download: IoMdDownload,
  fork: GoRepoForked,
  info: FaInfoCircle,
  issue: GoIssueOpened,
  law: GoLaw,
  package: GoPackage,
  premium: FaArrowCircleUp,
  star: GoStar,
  times: FaTimesCircle,
  users: FaUsers,
  wrench: FaWrench,
};

export const IconSprite = () => (
  <svg className="hidden">
    {Object.entries(Icons).map(([name, Icon]) => (
      <Icon key={name} id={`i-${name}`} />
    ))}
  </svg>
);

type SpriteIconProps = {
  name: keyof typeof Icons;
  color?: string;
};

export const SpriteIcon = ({ name, color }: SpriteIconProps) => (
  <svg width="1em" height="1em" color={color}>
    <use href={`#i-${name}`} />
  </svg>
);
