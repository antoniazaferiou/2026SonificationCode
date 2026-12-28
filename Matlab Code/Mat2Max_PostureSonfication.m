% Mat2Max_PostureSonfication
% Author: Rocky Mazorow
% Date Created: 12/22/2026

% Modify the values in 

%% Initialize Variables

% Connect to Max
u = udpport("datagram");
fs = 44100;         % Sampling rate of Max
frameSize = 512;     % I/O vector size of Max
duration = 15;       % Duration of audio
numFrames = floor( (duration*fs) / frameSize);
fps = floor(numFrames / duration);   % Frames per sec

% Mute volume at beginning
oscsend(u, '/test', 'ffff', 0, 0, 4, 0);

%% Define Posture Angles

% Create matrix of angles
%     Column 1 = Frame Number
%     Column 2 = Frontal Plane - L/R Angles
%     Column 3 = Sagittal Plane - Forward Angles
%     Column 4 = Sagittal Plane - Backward Angles
angles = ones(numFrames, 4) * 0.1;      % Sometimes Max doesn't like pure zero
angles(:,1) = 1:numFrames;

% Modify angles(:,1) if Frontal Plane is changing from zero

% Forward and then Backward Lean (note 1, notes 1-4, notes 4, notes 4-1, note 1, 
%                                 notes 1-4, notes 4, notes 4-1, note 1)
% "Forward Angle" plays the whole time since it also controls the constant tone
%    (can handle positive and negative angles)
forward = [zeros(1, fps) ...
    linspace(0, 18, fps*2) ...  
    ones(1, fps)*18 ...
    linspace(18, 0, fps*2) ...
    linspace(0, -18, fps*2) ...  
    ones(1, fps)*-18 ...
    linspace(-18, 0, fps*2) ...
    zeros(1, fps)];
% Adds extra zeros add end to match duration
forward = [forward zeros(1, numFrames - length(forward))];    
angles(:,3) = forward;

% "Backward Angle" only plays for values of "Forward Angle" that are negative 
angles(:,4) = min(forward, 0);

%% Adjust Angles for Max

% Posture_Sonification_120726 Plugin expects whole numbers for input for
% Forward and Backwards Posture. Frontal Plane can be a range of floats

% Forward AP
%    (-inf, -17.5] = 3
%    (-17.5, -12.5] = 2
%    (-12.5, -7.5] = 1
%    (-7.5, 5] = 0
%    (5, 10] = 1
%    (10, 15] = 2
%    (15, inf) = 3
%    Option 4 = no sound (mute)
% Backward AP
%    (-inf, -17.5] = 3
%    (-17.5, -12.5] = 2
%    (-12.5, -7.5] = 1
%    (-7.5, inf) = 0

% Classify AP angles into notes
adjAngles = angles;

adjAngles(:,3) = discretize(adjAngles(:,3), ...
    [-Inf -17.5 -12.5 -7.5 5 10 15 Inf], ...
    [-3 -2 -1 0.1 1 2 3], ...
    'IncludedEdge', 'right');
adjAngles(:,4) = discretize(adjAngles(:,4), ...
    [-Inf -17.5 -12.5 -7.5 Inf], ...
    [3 2 1 0], ...
    'IncludedEdge', 'right');

%% Send to Max

disp('Sending to Max...');

% Send sound to Max
for fcount = 1:numFrames
    oscsend(u, '/test', 'ffff', adjAngles(fcount,1), ...
        adjAngles(fcount,2), ...
        adjAngles(fcount,3), ...
        adjAngles(fcount,4));
    pause(0.0015)
end

disp('Audio Finished.');

% Mute volume and release Max
oscsend(u, '/test', 'ffff', fcount+1, 0, 4, 0);
clear u

