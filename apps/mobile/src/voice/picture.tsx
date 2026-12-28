import { RTCView } from 'react-native-webrtc';

/** A moving picture as large as its place. It brings the voice library along, so it is loaded where somebody is seen (`room/cams.tsx`), never before. */
export default function Picture({ at, mirror }: { at: string; mirror: boolean }) {
  return <RTCView streamURL={at} objectFit="cover" mirror={mirror} zOrder={0} style={{ flex: 1 }} />;
}
