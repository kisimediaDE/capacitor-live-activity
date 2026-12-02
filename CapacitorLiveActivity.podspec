require 'json'

package = JSON.parse(File.read(File.join(__dir__, 'package.json')))
repository_url = package['repository']['url'].delete_prefix('git+')

Pod::Spec.new do |s|
  s.name = 'CapacitorLiveActivity'
  s.version = package['version']
  s.summary = package['description']
  s.license = package['license']
  s.homepage = repository_url.delete_suffix('.git')
  s.author = package['author']
  s.source = { :git => repository_url, :tag => "v#{s.version}" }
  s.source_files = 'ios/Sources/**/*.{swift,h,m,c,cc,mm,cpp}'
  s.resource_bundles = { 'CapacitorLiveActivity' => ['ios/Sources/LiveActivityPlugin/PrivacyInfo.xcprivacy'] }
  s.ios.deployment_target = '16.0'
  s.dependency 'Capacitor', '~> 9.0'
  s.swift_version = '6.0'
end
