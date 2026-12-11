Pod::Spec.new do |s|
  s.name           = 'StoreCountry'
  s.version        = '0.1.0'
  s.summary        = 'Country of the App Store account (StoreKit Storefront) for LUMEN.'
  s.description    = s.summary
  s.license        = 'UNLICENSED'
  s.author         = 'LUMEN'
  s.homepage       = 'https://lumen.app'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '**/*.swift'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
end
