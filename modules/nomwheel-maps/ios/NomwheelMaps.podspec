Pod::Spec.new do |s|
  s.name           = 'NomwheelMaps'
  s.version        = '1.0.0'
  s.summary        = 'Apple MapKit place search for Nomwheel'
  s.description    = 'Local Expo module wrapping MKLocalSearch and MKLocalPointsOfInterestRequest.'
  s.author         = ''
  s.homepage       = 'https://example.invalid/nomwheel'
  s.license        = { :type => 'MIT' }
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'MapKit', 'CoreLocation'

  s.source_files = "**/*.{h,m,swift}"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
