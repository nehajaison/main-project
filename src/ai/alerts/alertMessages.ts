export function getAlertMessage(type: string) {
  switch (type) {
    case "multiple_people_detected":
      return "⚠️ Multiple people detected";

    case "phone_detected":
      return "📱 Phone detected. Please keep phone away.";

    case "book_detected":
      return "📖 Book detected. Remove unauthorized material.";

    case "face_not_visible":
      return "👤 Face not visible. Please look at the screen.";

    case "multiple_faces_detected":
      return "⚠️ Multiple faces detected.";

    case "head_turned":
      return "👀 Please look straight at the screen.";

    case "looking_down":
      return "⬇️ Please stop looking down.";

    case "tab_switch":
      return "⚠️ Tab switching detected.";

    case "copy_paste":
      return "⚠️ Copy / Paste not allowed.";

    case "audio_detected":
      return "🔊 Audio detected near you.";

    case "fullscreen_exit":
      return "⚠️ Fullscreen required.";

    default:
      return null;
  }
}
