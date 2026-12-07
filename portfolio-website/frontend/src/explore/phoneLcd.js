// Text and palette for the desk phone's caller-ID display.
export function getPhoneLcdContent(incident, timeShort, ringing = false) {
  if (ringing) {
    return {
      mode: 'ringing',
      bg: '#3a2a05',
      border: '#ffcf4a',
      header: `EXT 4207 · ${timeShort} IST`,
      headerColor: '#ffe08a',
      title: 'INCOMING CALL',
      subtitle: 'Click the phone to answer',
      subtitleColor: '#ffe08a',
    }
  }
  if (incident?.active) {
    return {
      mode: 'alert',
      bg: '#2b0d0c',
      border: '#ff594a',
      header: `PAGER ALERT · ${timeShort} IST`,
      headerColor: '#ffb3aa',
      title: `SEV-1: ${(incident.scenarioId || '').toUpperCase()}`,
      subtitle: 'Answer -> MacTerminal',
      subtitleColor: '#ffd6d2',
    }
  }
  return {
    mode: 'idle',
    bg: '#0b2232',
    border: '#2f7296',
    header: `EXT 4207 · ${timeShort} IST`,
    headerColor: '#8fdcff',
    title: 'LINE 1: READY',
    subtitle: 'Pickup -> Mail · Direct Dial',
    subtitleColor: '#9ed7c9',
  }
}
