import { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import { playSong } from '../api/music';

const PlayerContext = createContext(null);

export function PlayerProvider({ children }) {
  const [currentSong, setCurrentSong] = useState(null);
  const [queue, setQueue] = useState([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);   // seconds
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.8);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState('none'); // 'none' | 'one' | 'all'
  const [showPanel, setShowPanel] = useState(false); // right panel
  const [panelTab, setPanelTab] = useState('lyrics'); // 'lyrics' | 'comments' | 'playlist'
  const audioRef = useRef(null);

  // Phát 1 bài từ queue
  const playSongFromQueue = useCallback((song, songs = null, index = 0) => {
    if (songs) {
      setQueue(songs);
      setQueueIndex(index);
    }
    setCurrentSong(song);
    setIsPlaying(true);
    playSong(song.id).catch(() => {});
  }, []);

  // Play / Pause
  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying((p) => !p);
  }, [isPlaying]);

  // Bài tiếp theo
  const nextSong = useCallback(() => {
    if (queue.length === 0) return;
    let nextIndex;
    if (isShuffle) {
      nextIndex = Math.floor(Math.random() * queue.length);
    } else {
      nextIndex = (queueIndex + 1) % queue.length;
    }
    setQueueIndex(nextIndex);
    const song = queue[nextIndex];
    setCurrentSong(song);
    setIsPlaying(true);
    playSong(song.id).catch(() => {});
  }, [queue, queueIndex, isShuffle]);

  // Bài trước
  const prevSong = useCallback(() => {
    if (queue.length === 0) return;
    // Nếu đã phát hơn 3 giây → quay về đầu bài
    if (progress > 3 && audioRef.current) {
      audioRef.current.currentTime = 0;
      setProgress(0);
      return;
    }
    const prevIndex = (queueIndex - 1 + queue.length) % queue.length;
    setQueueIndex(prevIndex);
    const song = queue[prevIndex];
    setCurrentSong(song);
    setIsPlaying(true);
    playSong(song.id).catch(() => {});
  }, [queue, queueIndex, progress]);

  // Khi audio element load song mới
  useEffect(() => {
    if (!audioRef.current || !currentSong) return;
    audioRef.current.src = currentSong.audio_file_url;
    audioRef.current.volume = volume;
    audioRef.current.play().catch(() => setIsPlaying(false));
  }, [currentSong]);

  // Volume
  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  // Seek
  const seekTo = (seconds) => {
    if (audioRef.current) {
      audioRef.current.currentTime = seconds;
      setProgress(seconds);
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current) setProgress(audioRef.current.currentTime);
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) setDuration(audioRef.current.duration);
  };

  const handleEnded = () => {
    if (repeatMode === 'one') {
      audioRef.current.currentTime = 0;
      audioRef.current.play();
    } else if (repeatMode === 'all' || queue.length > 1) {
      nextSong();
    } else {
      setIsPlaying(false);
    }
  };

  const openPanel = (tab = 'lyrics') => {
    setPanelTab(tab);
    setShowPanel(true);
  };

  return (
    <PlayerContext.Provider value={{
      currentSong, queue, isPlaying, progress, duration,
      volume, isShuffle, repeatMode, showPanel, panelTab,
      audioRef,
      playSongFromQueue, togglePlay, nextSong, prevSong,
      seekTo, setVolume, setIsShuffle, setRepeatMode,
      setShowPanel, setPanelTab, openPanel,
    }}>
      {children}
      <audio
        ref={audioRef}
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={handleEnded}
        style={{ display: 'none' }}
      />
    </PlayerContext.Provider>
  );
}

export const usePlayer = () => useContext(PlayerContext);
