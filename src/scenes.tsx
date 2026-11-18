import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, PanResponder, Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';
import { AnglerSVG, CreatureSVG, creatureMotion, DecorSVG, RiverProps } from './art';
import type { Decoration, Resident } from './data';
import { color } from './ui';

const clamp = (n: number, lower: number, upper: number) => Math.max(lower, Math.min(upper, n));

function useSize() {
  const [size, setSize] = useState({ width: 0, height: 0 });
  function onLayout(event: LayoutChangeEvent) {
    const { width, height } = event.nativeEvent.layout;
    setSize({ width, height });
  }
  return { ...size, onLayout };
}

function SwimmingFish({ fish, index, width, height, inspect }: {
  fish: Resident; index: number; width: number; height: number; inspect?: (fish: Resident) => void;
}) {
  const movement = useRef(new Animated.Value(0)).current;
  const motion = creatureMotion(fish.species, fish.collection);
  useEffect(() => {
    if (motion === 'sessile') return;
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(movement, { toValue: 1, duration: 3800 + index % 7 * 490, useNativeDriver: true, isInteraction: false }),
      Animated.timing(movement, { toValue: 0, duration: 3800 + index % 7 * 490, useNativeDriver: true, isInteraction: false }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [index, motion, movement]);
  const resting = motion === 'sessile' || motion === 'crawl';
  const amplitude = motion === 'swim' ? width * .33 : motion === 'crawl' ? width * .12 : width * .07;
  const size = index < 6 ? 88 : 65;
  return <Animated.View pointerEvents={inspect ? 'auto' : 'none'} style={{
    position: 'absolute', width: size, height: size * .6,
    left: width * (.14 + (index * 7 % 15) / 100), top: height * (resting ? .72 : .12 + (index * 17 % 49) / 100),
    transform: [
      { translateX: movement.interpolate({ inputRange: [0, 1], outputRange: [0, amplitude] }) },
      { translateY: movement.interpolate({ inputRange: [0, .5, 1], outputRange: [0, resting ? -3 : -15, 0] }) },
    ],
  }}>
    {inspect ? <Pressable accessibilityRole="button" accessibilityLabel={fish.species} onPress={() => inspect(fish)} style={StyleSheet.absoluteFill}>
      <CreatureSVG species={fish.species} category={fish.collection} />
    </Pressable> : <CreatureSVG species={fish.species} category={fish.collection} />}
  </Animated.View>;
}

function TankDecoration({ item, width, height, edit, move, select, dragging }: {
  item: Decoration; width: number; height: number; edit: boolean;
  move?: (item: Decoration) => void; select?: (item: Decoration) => void; dragging?: (active: boolean) => void;
}) {
  const offset = useRef(new Animated.ValueXY()).current;
  const coordinate = (dx: number, dy: number) => ({
    x: clamp(item.x + dx / width, .09, .91),
    y: clamp(item.y + dy / height, .09, .91),
  });
  const pan = PanResponder.create({
    onStartShouldSetPanResponder: () => edit,
    onPanResponderGrant: () => { dragging?.(true); select?.(item); },
    onPanResponderMove: (_, gesture) => {
      const target = coordinate(gesture.dx, gesture.dy);
      offset.setValue({ x: (target.x - item.x) * width, y: (target.y - item.y) * height });
    },
    onPanResponderRelease: (_, gesture) => {
      dragging?.(false);
      offset.setValue({ x: 0, y: 0 });
      move?.({ ...item, ...coordinate(gesture.dx, gesture.dy) });
    },
    onPanResponderTerminate: () => { dragging?.(false); offset.setValue({ x: 0, y: 0 }); },
  });
  return <Animated.View {...pan.panHandlers} pointerEvents={edit ? 'auto' : 'none'} style={{
    position: 'absolute', left: width * item.x - 38, top: height * item.y - 38,
    width: 76, height: 76, transform: offset.getTranslateTransform(),
  }}><DecorSVG type={item.type} color={item.color} /></Animated.View>;
}

export function Aquarium({ decorations, fish, move, select, dragging, inspect, children, height = 490 }: {
  decorations: Decoration[]; fish: Resident[]; move?: (item: Decoration) => void; select?: (item: Decoration) => void; dragging?: (active: boolean) => void;
  inspect?: (fish: Resident) => void; children?: ReactNode; height?: number;
}) {
  const size = useSize();
  return <View style={[scene.tankFrame, { height }]}>
    <View onLayout={size.onLayout} style={scene.tank}>
      <LinearGradient colors={['#81c7c8', '#488e96', '#215e69']} style={StyleSheet.absoluteFill} />
      <Svg pointerEvents="none" viewBox="0 0 360 500" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Path d="M72 0H122L45 450H0ZM184 0H225L154 450H109ZM301 0H347L276 450H228Z" fill="#d9f9f5" opacity={.12} />
        <Path d="M0 430L43 420L105 432L178 416L254 435L308 421L360 430V500H0Z" fill="#d7c594" />
        {[32, 89, 145, 219, 290].map((x, i) => <Circle key={x} cx={x} cy={97 + (i * 59 % 250)} r={2 + i % 2} stroke="white" opacity={.33} fill="none" />)}
      </Svg>
      {size.width > 0 && <>
        {fish.map((resident, index) => <SwimmingFish key={resident.id} fish={resident} index={index} {...size} inspect={inspect} />)}
        {decorations.map(item => <TankDecoration key={item.id} item={item} {...size} edit={!!move} move={move} select={select} dragging={dragging} />)}
      </>}
      <View pointerEvents="none" style={scene.glass} />
      {children && <View pointerEvents="none" style={scene.tankCaption}>{children}</View>}
    </View>
  </View>;
}

export function River({ mode, onGesture, dragging, children }: {
  mode?: 'cast' | 'reel'; onGesture?: () => void; dragging?: (active: boolean) => void; children?: ReactNode;
}) {
  const { width, height, onLayout } = useSize();
  const [drag, setDrag] = useState({ x: 0, y: 0 });
  const [touching, setTouching] = useState(false);
  const tip = { x: width * .32, y: height * .68 };
  const rest = mode === 'cast' ? tip : { x: width * .62, y: height * .765 };
  const x = clamp(rest.x + drag.x, 15, Math.max(15, width - 15));
  const y = clamp(rest.y + drag.y, height * .35, height * .96);
  const pan = PanResponder.create({
    onStartShouldSetPanResponder: () => !!mode,
    onMoveShouldSetPanResponder: () => !!mode,
    onPanResponderGrant: () => { dragging?.(true); setTouching(true); },
    onPanResponderMove: (_, gesture) => setDrag({ x: gesture.dx, y: gesture.dy }),
    onPanResponderRelease: (_, gesture) => {
      dragging?.(false);
      setDrag({ x: 0, y: 0 });
      setTouching(false);
      if (mode === 'cast' && (gesture.dx > 42 || gesture.dy < -42)) onGesture?.();
      if (mode === 'reel' && (gesture.dx < -38 || gesture.dy > 38)) onGesture?.();
    },
    onPanResponderTerminate: () => { dragging?.(false); setDrag({ x: 0, y: 0 }); setTouching(false); },
  });
  return <View onLayout={onLayout} {...pan.panHandlers} style={scene.river}
    accessibilityLabel={mode === 'cast' ? 'Swipe up or right to cast' : mode === 'reel' ? 'Drag left or down to reel in' : undefined}>
    <LinearGradient colors={['#c9e1da','#e9e6d5','#d6e1d7']} style={StyleSheet.absoluteFill} />
    <LinearGradient colors={['#639f9f','#256b75']} style={scene.riverWater} />
    {width > 0 && height > 0 && <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={width} height={height} viewBox="0 0 360 500" preserveAspectRatio="none" style={StyleSheet.absoluteFill}>
        <Path d="M0 221L34 170L72 206L111 147L162 216L207 158L252 205L298 150L360 202V250H0Z" fill="#4e7977" />
        <Path d="M0 340L85 420L75 500H0Z" fill="#b4a078" />
        <Path d="M40 330h78m92 78h61m-150 49h47" stroke="#ddeee7" opacity={.42} strokeWidth=".7" />
      </Svg>
      <RiverProps width={width} height={height} />
      <View style={{ position: 'absolute', left: tip.x - 136, top: tip.y - 8, height: 112, width: 144 }}><AnglerSVG /></View>
      {(mode !== 'cast' || touching) && <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Path d={`M${tip.x} ${tip.y} Q${(tip.x + x) / 2} ${Math.max(tip.y, y) + 10} ${x} ${y}`} stroke="#243b3e" strokeWidth={1.2} fill="none" />
        <Ellipse cx={x} cy={y + 7} rx={15} ry={3} stroke="#ddf5ee" opacity={.65} fill="none" />
        <Circle cx={x} cy={y} r={6.5} fill="#f5f0dc" stroke="#304a4a" />
        <Path d={`M${x - 6} ${y} a6 6 0 0 1 12 0 Z`} fill="#de6343" />
        <Path d={`M${x} ${y + 7} v22 q0 8 6 3`} stroke="#34565d" fill="none" />
      </Svg>}
    </View>}
    {children}
  </View>;
}

const scene = StyleSheet.create({
  tankFrame: { borderRadius: 29, padding: 8, backgroundColor: '#2e575b' },
  tank: { flex: 1, borderRadius: 21, overflow: 'hidden', backgroundColor: color.water },
  glass: { ...StyleSheet.absoluteFillObject, borderRadius: 17, borderWidth: 1, borderColor: '#d8f4edaa', margin: 5 },
  tankCaption: { position: 'absolute', bottom: 17, left: 15, right: 14 },
  river: { minHeight: 470, height: 500, borderRadius: 28, overflow: 'hidden', backgroundColor: color.mint },
  riverWater: { position: 'absolute', top: '50%', left: 0, right: 0, bottom: 0 },
});
