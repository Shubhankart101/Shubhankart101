import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useCanvasReady, useDesk } from './deskHooks.js'
import { htmlScreenEventHandlers } from './focus.js'
import { DeskHtml, Part, Prop } from './kit.jsx'
import RolodexCard from './RolodexCard.jsx'

const CARD_PX = 360
const CARD_WIDTH = 0.26
const now = () => performance.now() / 1000

function Knob({ knobRef, x }) {
  return (
    <group ref={knobRef} position={[x, 0.13, -0.02]}>
      <Part rotation-z={Math.PI / 2} geometry={<cylinderGeometry args={[0.024, 0.024, 0.022, 18]} />} color="#202022" roughness={0.5} />
      <mesh rotation-z={Math.PI / 2} position={[x < 0 ? -0.012 : 0.012, 0, 0]}>
        <cylinderGeometry args={[0.014, 0.014, 0.004, 16]} />
        <meshStandardMaterial color="#b5b5b5" metalness={0.7} roughness={0.3} />
      </mesh>
      {[0, 1, 2].map((notch) => (
        <mesh key={notch} rotation-x={(notch * Math.PI) / 3}>
          <boxGeometry args={[0.024, 0.052, 0.006]} />
          <meshStandardMaterial color="#34363a" roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}

export function Rolodex() {
  const desk = useDesk()
  const ready = useCanvasReady()
  const focused = desk.mode === 'explore' && desk.top === 'rolodex'
  const showCard = ['desk', 'rolodex'].includes(desk.spot)

  const leftKnobRef = useRef()
  const rightKnobRef = useRef()
  const cardGroupRef = useRef()
  const flipRef = useRef({ start: -10, knobFrom: 0, knobTo: 0 })

  const triggerFlip = () => {
    const currentAngle = leftKnobRef.current?.rotation.x ?? flipRef.current.knobTo
    flipRef.current = {
      start: now(),
      knobFrom: currentAngle,
      knobTo: currentAngle + Math.PI * 0.65,
    }
  }

  useFrame(() => {
    const dt = now() - flipRef.current.start
    const t = Math.min(1, Math.max(0, dt / 0.48))
    const spring = t >= 1 ? 1 : 1 - Math.exp(-8.5 * t) * Math.cos(13.5 * t)
    const knobAngle = flipRef.current.knobFrom + (flipRef.current.knobTo - flipRef.current.knobFrom) * spring
    if (leftKnobRef.current) leftKnobRef.current.rotation.x = knobAngle
    if (rightKnobRef.current) rightKnobRef.current.rotation.x = knobAngle
    if (cardGroupRef.current) {
      const cardOvershoot = t >= 1 ? 0 : Math.exp(-9 * t) * Math.sin(15 * t) * 0.38
      cardGroupRef.current.rotation.x = -0.3 + cardOvershoot
    }
  })

  return (
    <group position={[0.98, 0, 0.16]} rotation-y={-0.4}>
      <Prop id="rolodex" name="Rolodex" enabled={!focused} onSelect={() => desk.focus('rolodex')} hit={[0.32, 0.3, 0.24]} hitAt={[0, 0.13, 0]} bubbleAt={[0, 0.33, 0]}>
        <Part position={[0, 0.03, 0]} geometry={<boxGeometry args={[0.3, 0.06, 0.2]} />} color="#141414" roughness={0.45} />
        <Part position={[0, 0.03, 0.101]} geometry={<boxGeometry args={[0.3, 0.03, 0.004]} />} color="#0b6f6f" />
        {[-0.14, 0.14].map((x) => <Part key={x} position={[x, 0.09, -0.02]} geometry={<boxGeometry args={[0.012, 0.12, 0.06]} />} color="#1d1d1d" />)}
        <Part position={[0, 0.13, -0.02]} rotation-z={Math.PI / 2} geometry={<cylinderGeometry args={[0.005, 0.005, 0.31, 10]} />} color="#9a9a9a" metalness={0.7} roughness={0.3} />
        <Knob knobRef={leftKnobRef} x={-0.162} />
        <Knob knobRef={rightKnobRef} x={0.162} />
        {[-0.09, 0, 0.09].map((x) => (
          <Part key={x} position={[x, 0.11, -0.02]} rotation-y={Math.PI / 2} geometry={<torusGeometry args={[0.022, 0.003, 8, 20]} />} color="#b5b5b5" metalness={0.7} roughness={0.3} />
        ))}
        {[-0.07, -0.05, -0.03].map((z, index) => (
          <mesh key={z} position={[0, 0.15, z]} rotation-x={-0.25 - index * 0.08}>
            <planeGeometry args={[0.26, 0.16]} />
            <meshStandardMaterial color={index % 2 ? '#efe9d8' : '#f6f1e3'} />
          </mesh>
        ))}
        <group ref={cardGroupRef} position={[0, 0.155, 0.0]} rotation-x={-0.3}>
          <mesh position={[0, 0, -0.002]}>
            <planeGeometry args={[CARD_WIDTH, 0.165]} />
            <meshStandardMaterial color="#fbf7e8" />
          </mesh>
          {ready && <DeskHtml
            transform
            position={[0, 0, 0.001]}
            distanceFactor={(CARD_WIDTH * 400) / CARD_PX}
            zIndexRange={[30, 10]}
            pointerEvents={focused ? 'auto' : 'none'}
            visible={showCard}
            wrapperProps={{ inert: !focused, ...htmlScreenEventHandlers }}
          >
            <div onClickCapture={(event) => {
              if (event.target instanceof Element && event.target.closest('[role="tab"]')) {
                triggerFlip()
              }
            }}>
              <RolodexCard profile={desk.profile} resumeUrl={desk.resumeUrl} projectCount={desk.projects.length} />
            </div>
          </DeskHtml>}
        </group>
      </Prop>
    </group>
  )
}
