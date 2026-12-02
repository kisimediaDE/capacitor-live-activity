// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "CapacitorLiveActivity",
    platforms: [.iOS(.v16)],
    products: [
        .library(
            name: "CapacitorLiveActivity",
            targets: ["LiveActivityPlugin"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor.git", from: "9.0.0")
    ],
    targets: [
        .target(
            name: "LiveActivityPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor")
            ],
            path: "ios/Sources/LiveActivityPlugin",
            resources: [.copy("PrivacyInfo.xcprivacy")]),
        .testTarget(
            name: "LiveActivityPluginTests",
            dependencies: ["LiveActivityPlugin"],
            path: "ios/Tests/LiveActivityPluginTests")
    ]
)
