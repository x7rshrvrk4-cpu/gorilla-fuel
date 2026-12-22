// Optional filmed demos. The exercise library ships two still photos per move
// (public-domain, free-exercise-db); the workout player alternates them as a
// simple motion cue. When a real clip exists, add it here and the player uses it
// instead — silent, looping, no audio focus, so the user's own music keeps playing.
//
//   "Pushups": { src: "/exercises/Pushups/demo.mp4", poster: "/exercises/Pushups/0.jpg" },
//
// Files go under public/exercises/<id>/. Keep each clip short (3–8 s loop) and
// compressed (H.264, ~720p, no audio track).

export type ExerciseVideo = { src: string; poster?: string };

export const EXERCISE_VIDEOS: Record<string, ExerciseVideo> = {};
