import Capacitor
import Foundation

// Capacitor owns the call during dispatch. The task only completes it once after reading its arguments.
private struct AsyncPluginCall: @unchecked Sendable {
    let call: CAPPluginCall
}

@objc(LiveActivityPlugin)
public class LiveActivityPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "LiveActivityPlugin"
    public let jsName = "LiveActivity"

    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "startActivity", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startActivityWithPush", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "startActivityScheduled", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "updateActivity", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "endActivity", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "isAvailable", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "isRunning", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getCurrentActivity", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "listActivities", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "observePushToStartToken", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "setUpdateTokenEndpoint", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "getActivityPushTokens", returnType: CAPPluginReturnPromise),
    ]

    private let implementationStorage: AnyObject? = {
        guard #available(iOS 16.2, *) else { return nil }
        return LiveActivity()
    }()

    @available(iOS 16.2, *)
    private var implementation: LiveActivity? { implementationStorage as? LiveActivity }

    public override func load() {
        super.load()
        if #available(iOS 16.2, *) {
            implementation?.plugin = self
        }
    }

    @objc func startActivity(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), let implementation else {
            call.unavailable("Live Activities require iOS 16.2+")
            return
        }

        guard let id = call.getString("id"),
            let attributes = call.getObject("attributes") as? [String: String],
            let contentState = call.getObject("contentState") as? [String: String]
        else {
            call.reject("Missing required parameters")
            return
        }

        let staleDate = call.getDouble("staleDate").map(NSNumber.init(value:))
        let response = AsyncPluginCall(call: call)
        Task {
            do {
                try await implementation.start(
                    id: id, attributes: attributes, content: contentState, staleDate: staleDate)
                response.call.resolve()
            } catch {
                response.call.reject("Failed to start activity: \(error.localizedDescription)")
            }
        }
    }

    @objc func startActivityWithPush(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), let implementation else {
            call.unavailable("Live Activities require iOS 16.2+")
            return
        }

        let id = call.getString("id") ?? UUID().uuidString
        let attributes = call.getObject("attributes") as? [String: String] ?? [:]
        let contentState = call.getObject("contentState") as? [String: String] ?? [:]
        let staleDate = call.getDouble("staleDate").map(NSNumber.init(value:))

        let response = AsyncPluginCall(call: call)
        Task {
            do {
                let activityId = try await implementation.startActivityWithPush(
                    id, attributes: attributes, content: contentState, staleDate: staleDate
                )
                response.call.resolve(["activityId": activityId])
            } catch {
                response.call.reject("startActivityWithPush failed: \(error.localizedDescription)")
            }
        }
    }

    @objc func startActivityScheduled(_ call: CAPPluginCall) {
        if #available(iOS 26.0, *), let implementation {
            guard let id = call.getString("id"),
                let attributes = call.getObject("attributes") as? [String: String],
                let contentState = call.getObject("contentState") as? [String: String],
                let startDate = call.getDouble("startDate"),
                let alertConfiguration = call.getObject("alertConfiguration")
            else {
                call.reject("Missing required parameters for scheduled activity")
                return
            }

            let enablePushToUpdate = call.getBool("enablePushToUpdate") ?? false
            let styleString = call.getString("style") ?? "standard"
            let alertConfig = alertConfiguration.compactMapValues { $0 as? String }
            let staleDate = call.getDouble("staleDate").map(NSNumber.init(value:))
            let response = AsyncPluginCall(call: call)

            Task {
                do {
                    let activityId = try await implementation.startActivityScheduled(
                        id: id,
                        attributes: attributes,
                        content: contentState,
                        startDate: Date(timeIntervalSince1970: startDate),
                        alertConfig: alertConfig,
                        enablePushToUpdate: enablePushToUpdate,
                        style: styleString,
                        staleDate: staleDate
                    )
                    response.call.resolve(["activityId": activityId])
                } catch {
                    response.call.reject("startActivityScheduled failed: \(error.localizedDescription)")
                }
            }
        } else {
            call.reject("startActivityScheduled requires iOS 26.0+")
        }
    }

    @objc func updateActivity(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), let implementation else {
            call.unavailable("Live Activities require iOS 16.2+")
            return
        }

        guard let id = call.getString("id"),
            let contentState = call.getObject("contentState") as? [String: String]
        else {
            call.reject("Missing required parameters")
            return
        }

        let staleDate = call.getDouble("staleDate").map(NSNumber.init(value:))
        let response = AsyncPluginCall(call: call)
        Task {
            await implementation.update(id: id, content: contentState, staleDate: staleDate)
            response.call.resolve()
        }
    }

    @objc func endActivity(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), let implementation else {
            call.unavailable("Live Activities require iOS 16.2+")
            return
        }

        guard let id = call.getString("id"),
            let contentState = call.getObject("contentState") as? [String: String]
        else {
            call.reject("Missing required parameters")
            return
        }

        let dismissalPolicy = call.getString("dismissalPolicy")
        let dismissalDate = call.getDouble("dismissalDate")

        if let dismissalPolicy, !["default", "immediate", "after"].contains(dismissalPolicy) {
            call.reject("Invalid dismissalPolicy: \(dismissalPolicy)")
            return
        }

        if dismissalPolicy == "after", dismissalDate == nil {
            call.reject("dismissalPolicy 'after' requires dismissalDate")
            return
        }

        let response = AsyncPluginCall(call: call)
        Task {
            await implementation.end(
                id: id,
                content: contentState,
                dismissalPolicy: dismissalPolicy,
                dismissalDate: dismissalDate.map(NSNumber.init(value:))
            )
            response.call.resolve()
        }
    }

    @objc func isAvailable(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), let implementation else {
            call.resolve(["value": false])
            return
        }
        call.resolve(["value": implementation.isAvailable()])
    }

    @objc func isRunning(_ call: CAPPluginCall) {
        guard let id = call.getString("id") else {
            call.reject("Missing activity id")
            return
        }
        guard #available(iOS 16.2, *), let implementation else {
            call.resolve(["value": false])
            return
        }
        call.resolve(["value": implementation.isRunning(id: id)])
    }

    @objc func getCurrentActivity(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), let implementation else {
            call.resolve([:])
            return
        }
        call.resolve(implementation.getCurrent(id: call.getString("id")) ?? [:])
    }

    @objc func listActivities(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), let implementation else {
            call.resolve(["items": []])
            return
        }
        call.resolve(["items": implementation.listActivities()])
    }

    @objc func observePushToStartToken(_ call: CAPPluginCall) {
        if #available(iOS 17.2, *), let implementation {
            implementation.observePushToStartToken()
            call.resolve()
        } else {
            call.reject("observePushToStartToken requires iOS 17.2+")
        }
    }

    @objc func setUpdateTokenEndpoint(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), let implementation else {
            call.unavailable("Live Activities require iOS 16.2+")
            return
        }

        guard let url = call.getString("url") else {
            call.reject("Missing update token endpoint url")
            return
        }

        var headers: [String: String] = [:]
        if let headerObject = call.getObject("headers") {
            for (key, value) in headerObject {
                guard let headerValue = value as? String else {
                    call.reject("Header '\(key)' value must be a string")
                    return
                }
                headers[key] = headerValue
            }
        }

        do {
            try implementation.setUpdateTokenEndpoint(url: url, headers: headers)
            call.resolve()
        } catch {
            call.reject(error.localizedDescription)
        }
    }

    @objc func getActivityPushTokens(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *), let implementation else {
            call.resolve(["items": []])
            return
        }
        let id = call.getString("id")
        call.resolve(["items": implementation.getActivityPushTokens(id: id)])
    }
}
