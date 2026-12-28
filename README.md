# IT Support Academy • Davis Tech Labs

## Start on Windows

Extract the entire ZIP first. With Node.js 22 or newer installed, double-click Start-Academy.cmd. Keep its terminal open. Alternatively run `npm run dev` in the extracted folder and open the printed address. No package installation is needed. The local launcher uses 127.0.0.1 on port 8000 and picks another free port if busy. Close an older local server before launching if you used that port for saved work.

To keep guest data visible, use the same browser profile, host, port and protocol as before. If you used VS Code Live Server, open this folder on the same Live Server address. Opening index.html directly from disk won't load the modules. Leave your old copy in place until verified.

## Where to go

1. Open **Enterprise AD DS → Open RSAT**. Start with USR-Identity on PAW-0. Enter the fictional code displayed in the exercise. Use the operator button to switch identities. USR-Server works on member servers via PAW-1. USR-Desk starts with password reset and unlock in Finance via PAW-2.
2. Select a container to search its subtree. Click or right-click a name to open properties. For a new user, select a destination OU and use USR- followed by the account name. Set a fictional password, then use Test user sign-in to complete a required change. Password values disappear on reload, so repeat the reset if needed.
3. In **Workplace → Enterprise shift · Remote desktop**, choose one of 22 cases and select Open ticket. Verify the callback, ask for details, request consent, then enter the assigned host. Use Start to open tools. Move windows by the title bar, resize from the corner and restore minimized windows from the taskbar.
4. Use the enterprise tabs to move between the same ticket and the management workstation. Open RSAT when prompted. Ask for a retest after your changes and record cause, repair and verification before resolving. The history page records scores. Save notes before leaving the page.
5. Select the day/time button in an administrator session to advance time. This drives scheduled work and session expiry. The lab starts on a fictional January 1, 2026. No jobs run in the background.
6. Original Workplace tickets, Help desk, lessons, drills, interviews, history and Infrastructure lab remain available. The original Infrastructure lab is a separate practice environment. Its changes do not alter enterprise cases.

## Implemented in this simulation

- One corp.local forest with functional and tier OUs, five-level ceiling, default deletion protection, OU moves and renaming, user creation/copy, properties, expiry, password rules and lockouts, multi-user name checking, scoped group nesting, cycle prevention, ACLs, computer joins and leaves, recovery keys, saved queries, group review and naming checks. Existing names are retained.
- Delegated OU rights, tier checks, PAW selection, simulated MFA, Protected Users restrictions and 240-minute privileged sessions. Tier 0 configures the lab. Permissions are a learning exercise, not an application security boundary.
- Group Policy creation, edits, filtering, inheritance, enforced and disabled links, unlinking, resultant settings, search caps and protocol probes. The password and lockout settings use domain links. Legacy Clients starts with a deliberate LLMNR exception for case 4112.
- Two controllers, GC and integrated DNS switches, role transfers, per-version replica snapshots, subnet matching, least-cost routes and link intervals. Use Diagnostics to test sign-in eligibility, protocols and share access. The Servers page shows database, disk, memory, CPU and LAN estimates. Exercise sizing uses database plus 4 GB of RAM and free space at least 110% of database size.
- Recycle Bin starts enabled. Empty OUs and unreferenced groups can be deleted after protection and dependencies are cleared. System State retains four snapshots of directory objects, roles, sites, policies and DNS. Restore replaces those records. It does not rewind a workstation or ticket history. Maintenance supports scheduled backups and inactive-account disabling, with a restricted Search-ADAccount pipeline and preview. Protected objects are excluded. Review unassigned groups manually.
- Twenty-two linked cases cover permissions, lockout, DNS, printing, camera, updates, startup load, DHCP, firewall, password reset, domain membership, policy, drive mapping, audio, display drivers, document recovery, file intake, scanning, print queues, unresponsive processes, Ethernet and service startup. The shift grades live state plus employee confirmation, with a minimum 24-character note, five points off per failed retest and ten points off after 120 lab minutes. Notes are not semantically graded.

## Partial and out of scope

The desktop is a Windows 10-style browser simulation. Files are small text records and shares model access. Applications, services, device state, registry values, DHCP, firewall, updates and PowerShell support selected operations only. Use help in either terminal and the arrow keys for command history. Search for cmd, services.msc, explorer or a filename in Start. The employee handles simulated sign-in after a restart. In the unresponsive browser case, rebooting against the employee’s request costs 20 points. Conversations follow scripted branches. An out-of-band simulation channel works even during network faults. Only the 22 enterprise cases use this desktop. The original 100 scenarios retain their own mechanics. There is no automatic conversion or replay of those scenarios in this forest.

Replication uses a single current writer and simulated scheduled copies. Stale replicas can serve reads, but edits require the current source online. This model omits multi-master conflict handling, native LDAP, SYSVOL, actual Kerberos tickets, real certificate services, complete Windows policy semantics, credential storage and full backup media. Controller sizing uses synthetic load values. No real Windows, VM, remote connection, endpoint agent or osTicket API is started.

## Progress and hosting

Guest history stays under academy-v3, existing tickets under academy-workplace and original lab state under academy-sandbox-v1. Enterprise data is separate under academy-forest-guest or a signed-in user ID, saved in this browser only. Use one tab at a time. The site detects competing enterprise saves. Reloading starts in guest mode. Sign back in to see an account's history. Avoid real credentials in the simulator.

Existing Supabase public client configuration and schema are included. Only scored attempts use the existing cloud history flow. The forest, workstation settings, chats and notes do not sync. No migration is needed for an existing configured project. The production database, cloud login and Vercel deployment were not exercised. For the existing static hosting setup, index.html, style.css and the runtime JS modules belong together at the site root. Keep the original deployment URL for existing browser data.

## Verification

Run `npm test` for the Node suite. Open /cases.html on the development server to repeat the 22 browser workflows using isolated temporary storage. It does not use the usual progress keys. See test-results.txt and BROWSER-QA.md for the recorded checks.
