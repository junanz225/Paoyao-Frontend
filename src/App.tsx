import WelcomePage from "./components/WelcomePage";
import {useCallback, useState} from "react";
import GameRoomPage from "./pages/GameRoomPage";
import {clearTabSession, restoreTabSession, saveTabSession} from "./utilities/tabSession";

export default function App() {
  const [session, setSession] = useState(restoreTabSession);
  const [name, setName] = useState(session?.name ?? "");
  const [notice, setNotice] = useState<string | null>(null);

  const handleExit = useCallback((message: string | null) => {
    clearTabSession();
    setNotice(message);
    setSession(null);
  }, []);

  if (!session) {
    return (
        <WelcomePage
            initialName={name}
            notice={notice}
            onJoin={(newName) => {
              setName(newName);
              setNotice(null);
              setSession(saveTabSession(newName));
            }}
        />
    );
  }

  return <GameRoomPage playerName={session.name} clientId={session.clientId} onExit={handleExit} />;
}
