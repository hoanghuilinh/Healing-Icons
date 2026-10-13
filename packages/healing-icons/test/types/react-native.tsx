// Type-level tests for React Native consumers (checked by tsc, never run).
import { useRef } from "react";
import type Svg from "react-native-svg";
import { HeartIcon, type IconName, type IconProps } from "@healing-icons/react-native";
import { HeartIcon as HeartFill } from "@healing-icons/react-native/fill";
import DeepHeart from "@healing-icons/react-native/outline/HeartIcon";
import { DynamicIcon } from "@healing-icons/react-native/dynamic";

const name: IconName = "arrow-left";
const props: IconProps = { size: 20, strokeWidth: 2, absoluteStrokeWidth: true, secondaryColor: "red", testID: "x" };

export function Example() {
  const ref = useRef<Svg>(null);
  return [
    <HeartIcon key="a" ref={ref} {...props} />,
    <HeartFill key="b" color="tomato" title="Like" onPress={() => {}} />,
    <DeepHeart key="c" />,
    <DynamicIcon key="d" name={name} variant="fill" fallback={null} />,
    // @ts-expect-error React Native sizes are numbers
    <HeartIcon key="e" size="2rem" />,
    // @ts-expect-error DynamicIcon requires a known name
    <DynamicIcon key="f" name="nope" />,
  ];
}
