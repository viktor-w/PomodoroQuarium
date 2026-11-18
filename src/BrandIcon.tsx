import Svg, { Circle, Path } from 'react-native-svg';

export function BrandIcon({ size = 23 }: { size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 5.5 9 9c4-3 7-2 11 3-4 5-7 6-11 3l-5 3.5z" stroke="#fff" strokeWidth={1.8} strokeLinejoin="round" />
    <Circle cx={15.5} cy={11.5} r={.85} fill="#fff" />
  </Svg>;
}
