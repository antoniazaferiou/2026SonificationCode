# 2026SonificationCode
This repository contains Max-MSP code for sonified biofeedback for the NSF CAREER grant (Award Number: 1944207). Code was developed by undergraduate "Artist in Residence" Richard Toothill. Design input from Antonia Zaferiou, Zahava Hirsch, Rafael Batya, and Rachel Mazorow.  

# Sonification with Max-MSP 9
# Required Installations
1. Cycling '74 Max 9
2. CNMAT's [ODOT Max Plugin] (https://cycling74.com/articles/cnmat-odot-tools-for-osc-and-beyond)
3. BBC Symphony Orchestra Plugin
# Setup Instructions
1. Install requirements above.
2. Move "MKCD System" directory to 'C:/Users/user_name/Documents' (Windows) or '~/Users/user_name/Documents' (MacOS).
3. Move "MKCD System v1.1" directory within your Max 9 projects folder.
4. Check vstpath location in "MKCD System/Data/pluginPresets.json" to match BBC Orchestra Plugin location.
  Default vstpath for Windows: 'C:/Program Files/Common Files/VST3/BBC Symphony Orchestra (64 Bit).vst3'
  Default vstpath for MacOS: '~/Library/Audio/Plug-Ins/VST3/BBC Symphony Orchestra (64 Bit).vst3'
5. Run Max 9.
6. Open up project and blank preset: File -> Open Project -> Max 9 Projects Folder -> MKCD System v1.1 -> MKCD System v1.1.maxproj
7. Make changes to preset, save, or open a preset from 'Preset' menu.
  NOTE: You can ignore the following messages when opening the project:
  buffer~: /Users/MSKCDLab/Documents/EditableMaxPatchers/03302022v13.5/soothing-white-noise-323619.mp3: can't open
  zgetfn (getvalueof_ext): corrupt object
  method getvalueof_ext called on invalid object
# Example Preset
An example preset "Documents/MKCD System/Presets/Posture_Sonification_120726.json" has been provided. This preset receives input from MATLAB in the form '    oscsend(udpport, '/test', 'ffff', frame_number, ML_angle, forward_angle, backward_angle;'. The forward and backward angles are expected to be discretized into values 0-4. An example MATLAB code is also provided to connect with Max and send sample data.
Before running this example, you must change one setting for your computer.
1. Scroll down to "ML Posture" module and select setting within "Feedback Mode" (purple box).
2. In pop-up, click 'Select audio file' and navigate to "Documents/MKCD System/Playback Files/soothing-white-noise-323619.mp3".
3. Close pop-up, click 'Save as', and save over example preset.
