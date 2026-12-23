"use client"
import React from 'react'
import dynamic from 'next/dynamic'

const ReactPlayerDynamic = dynamic(() => import('react-player'), { ssr: false })

const Room = () => {
  const [userStream, setUserStream] = React.useState<MediaStream | null>(null)
  const [streamError, setStreamError] = React.useState('')
  const videoRef = React.useRef<HTMLVideoElement>(null)

  React.useEffect(() => {
    if (videoRef.current) {
      // A MediaStream belongs to the browser's media layer, not a Blob URL.
      // Assign it to a native video element through srcObject.
      videoRef.current.srcObject = userStream

      if (userStream) {
        videoRef.current.play().catch(() => {
          setStreamError('The camera started, but the browser blocked automatic playback.')
        })
      }
    }
  }, [userStream])

  React.useEffect(() => {
    return () => {
      // Stop camera and microphone tracks when this component is removed.
      userStream?.getTracks().forEach(track => track.stop())
    }
  }, [userStream])

  const callUser = async (
    audio: boolean,
    video: { width: number; height: number }
  ): Promise<void> => {
    setStreamError('')

    if (!navigator.mediaDevices?.getUserMedia) {
      setStreamError('Camera and microphone access is not supported by this browser.')
      return
    }

    try {
      // Browser permission is required, and this can fail after the click.
      // The actual error is handled here instead of being replaced with a generic exception.
      const stream = await navigator.mediaDevices.getUserMedia({
        audio,
        video
      })
      setUserStream(stream)
    } catch (error) {
      if (error instanceof DOMException) {
        if (error.name === 'NotAllowedError') {
          setStreamError('Permission was denied. Allow camera and microphone access in browser settings.')
        } else if (error.name === 'NotFoundError') {
          setStreamError('No camera or microphone was found.')
        } else if (error.name === 'NotReadableError') {
          setStreamError('The camera or microphone is being used by another application.')
        } else if (error.name === 'OverconstrainedError') {
          setStreamError('The requested camera resolution is not supported.')
        } else {
          setStreamError(error.message || 'Error accessing user media.')
        }
      } else {
        setStreamError('Error accessing user media.')
      }
    }
  }

  const stopUserStream = () => {
    userStream?.getTracks().forEach(track => track.stop())
    setUserStream(null)
    setStreamError('')
  }

  return (
    <div>
      <div>
        <ReactPlayerDynamic src='https://youtu.be/T0X22uZR81M?si=eFmGxpnJnG_oU7QC'
          controls={true}
          width="1080px"
          height="600px"
        />
      </div>

      <button onClick={() => callUser(true, { width: 1080, height: 600 })}>
        Start Stream
      </button>

      {userStream && (
        <button onClick={stopUserStream}>
          Stop Stream
        </button>
      )}

      {streamError && <p role="alert">{streamError}</p>}

      <div>
        {/*
          The previous ReactPlayer preview used url and createObjectURL(MediaStream).
          ReactPlayer v3 uses src for URLs, and createObjectURL cannot convert a live MediaStream.
          This native video element is the correct preview for getUserMedia().
        */}
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          controls
          width="1080"
          height="600"
        />
      </div>
    </div>
  )
}

export default Room