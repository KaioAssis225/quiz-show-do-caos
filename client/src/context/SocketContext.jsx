import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connectionId, setConnectionId] = useState(null);
  const [publicState, setPublicState] = useState(null);
  const [privateState, setPrivateState] = useState(null);

  useEffect(() => {
    const s = io(window.location.origin, {
      transports: ['websocket', 'polling']
    });

    s.on('connect', () => setConnectionId(s.id));
    s.on('disconnect', () => {
      setConnectionId(null);
      setPublicState(null);
      setPrivateState(null);
    });

    s.on('room:state', ({ publicState: pub, privateState: priv }) => {
      if (pub) setPublicState(pub);
      setPrivateState(priv ?? null);
    });

    setSocket(s);
    return () => {
      s.removeAllListeners();
      s.disconnect();
    };
  }, []);

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected: connectionId !== null,
        connectionId,
        publicState,
        setPublicState,
        privateState,
        setPrivateState
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
