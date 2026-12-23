// Speaks a line muted and prints when each word starts, as JSON.
// Usage: word-times <voice id> <words per minute> <text>
import AppKit

final class Recorder: NSObject, NSSpeechSynthesizerDelegate {
  var started = Date()
  var words: [[String: Any]] = []

  func speechSynthesizer(_ s: NSSpeechSynthesizer, willSpeakWord r: NSRange, of text: String) {
    words.append(["at": Date().timeIntervalSince(started), "loc": r.location, "len": r.length])
  }
  func speechSynthesizer(_ s: NSSpeechSynthesizer, didFinishSpeaking ok: Bool) {
    FileHandle.standardOutput.write(try! JSONSerialization.data(withJSONObject: words))
    exit(ok ? 0 : 1)
  }
}

let args = CommandLine.arguments
guard args.count == 4, let rate = Float(args[2]),
      let synth = NSSpeechSynthesizer(voice: .init(rawValue: args[1])) else { exit(2) }
let recorder = Recorder()
synth.delegate = recorder
synth.rate = rate
synth.volume = 0
recorder.started = Date()
synth.startSpeaking(args[3])
RunLoop.main.run(until: Date().addingTimeInterval(45))
exit(3)
