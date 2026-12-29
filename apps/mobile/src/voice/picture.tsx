import { RTCView } from 'react-native-webrtc';

/** A moving picture as large as its place. It brings the voice library along, so it is loaded where somebody is seen (`room/cams.tsx`, `room/live-place.tsx`), never before. */
export default function Picture({ at, mirror, whole, onSeen }: { at: string; mirror: boolean; /** Nothing of it is cut off; what is left over stays empty. */ whole?: boolean; /** The first picture is there. */ onSeen?: () => void }) {
  return <RTCView streamURL={at} objectFit={whole ? 'contain' : 'cover'} mirror={mirror} zOrder={0} {...(onSeen ? { onDimensionsChange: onSeen } : {})} style={{ flex: 1 }} />;
}
