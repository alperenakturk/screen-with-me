package com.oney.WebRTCModule

import java.util.concurrent.Executor

/** The one thread on which the library touches its pictures and lines. It is open only inside its own package, hence this file's place. */
val libraryThread: Executor get() = ThreadUtils.getExecutor()
