package com.moviemigo.phone

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PhoneModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MoviemigoPhone")
    Function("takeSharedText") { SharedText.take() }
  }
}
