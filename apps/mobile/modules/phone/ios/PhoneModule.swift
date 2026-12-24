import ExpoModulesCore

public class PhoneModule: Module {
  public func definition() -> ModuleDefinition {
    Name("MoviemigoPhone")

    // The app's own store (expo-sqlite keeps it in Documents/SQLite) holds which rooms this person was in: no backup, no iCloud.
    // The mark stands on the folder, so it counts for every file in it, also for later ones.
    Function("keepOutOfBackups") { () -> Bool in
      guard var folder = self.appContext?.config.documentDirectory?.appendingPathComponent("SQLite", isDirectory: true) else { return false }
      do {
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        var mark = URLResourceValues()
        mark.isExcludedFromBackup = true
        try folder.setResourceValues(mark)
        return true
      } catch {
        return false
      }
    }
  }
}
