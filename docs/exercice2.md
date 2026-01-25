# Exercice 2 — Configuration des serveurs (physiques & virtuels)

Ce livrable décrit la configuration cible des hôtes de virtualisation, des VM, du réseau et des règles de base pour NovaSanté, en cohérence avec l’architecture validée à l’Exercice 1.

## 1. Hôtes de virtualisation (socle)

**Hypothèse de maquette** : 2 hôtes VMware (ou équivalent) pour la redondance et la capacité.

| Hôte | Rôle | CPU | RAM | Stockage local | Remarques |
| --- | --- | --- | --- | --- | --- |
| HV-01 | Hyperviseur principal | 2×8 vCPU | 64 Go | 2 To SSD | Héberge les VM critiques (AD/DNS, fichiers). |
| HV-02 | Hyperviseur secondaire | 2×8 vCPU | 64 Go | 2 To SSD | Héberge les VM applicatives (messagerie, supervision, backup). |

> L’allocation tient compte du critère **C3.2** (efficience) : charges réparties, pas de sur-allocation.

## 2. Inventaire des VM (rôle, IP, ressources)

**VLAN serveurs : 60 — 192.168.60.0/24 (passerelle 192.168.60.1)**

| VM | OS | Rôle | vCPU | RAM | Disque | IP statique | Remarques |
| --- | --- | --- | --- | --- | --- | --- | --- |
| VM-AD01 | Windows Server | AD DS + DNS (+ DHCP si délégué) | 4 | 8 Go | 120 Go | 192.168.60.10 | Contrôleur de domaine principal. |
| VM-FIC01 | TrueNAS (BSD) | Fichiers partagés | 4 | 16 Go | 4 To (data) + 120 Go (OS) | 192.168.60.20 | Partages SMB, ACL via AD. |
| VM-MAIL01 | Linux | Messagerie (simulation) | 2 | 4 Go | 80 Go | 192.168.60.30 | Service mail interne (Postfix/Dovecot ou forwardemail). |
| VM-BACK01 | Linux | Sauvegardes (Bacula) | 2 | 4 Go | 500 Go | 192.168.60.40 | Sauvegardes quotidiennes. |
| VM-MON01 | Linux | Supervision (Zabbix) | 2 | 4 Go | 80 Go | 192.168.60.50 | Supervision basique. |
| VM-CLI01 | Ubuntu Desktop | Poste utilisateur (unique) | 2 | 4 Go | 60 Go | 192.168.10.50 | Poste test (VLAN 10). |

> Pour l’exercice 2, les **VM obligatoires** sont AD/DNS, fichiers, messagerie, **et un seul poste utilisateur Ubuntu**.

## 3. Réseau : adressage, segmentation, règles PF

### 3.1 Adressage IP (rappel)

| VLAN | Usage | Réseau | Passerelle |
| --- | --- | --- | --- |
| 10 | Personnel | 192.168.10.0/24 | 192.168.10.1 |
| 20 | Commercial | 192.168.20.0/24 | 192.168.20.1 |
| 30 | RH | 192.168.30.0/24 | 192.168.30.1 |
| 40 | Direction | 192.168.40.0/24 | 192.168.40.1 |
| 50 | Informatique | 192.168.50.0/24 | 192.168.50.1 |
| 60 | Serveurs | 192.168.60.0/24 | 192.168.60.1 |
| 70 | VPN | 192.168.70.0/24 | 192.168.70.1 |
| 80 | Wi‑Fi | 192.168.80.0/24 | 192.168.80.1 |
| 90/100 | Imprimantes | 192.168.90.0/24 / 192.168.100.0/24 | 192.168.90.1 / 192.168.100.1 |

### 3.2 Segmentation et inter‑VLAN (pfSense)

- **Routeur/pare‑feu :** pfSense, trunk VLAN vers le switch.
- **Routage inter‑VLAN** activé avec règles restrictives par défaut.

### 3.3 Règles de base (exemple PF/pfSense)

| Source | Destination | Ports | Action | Commentaire |
| --- | --- | --- | --- | --- |
| VLAN 10/20/30/40/50 | VLAN 60 (AD/DNS) | 53, 88, 389, 445, 464 | Allow | Services AD/DNS/Kerberos/SMB. |
| VLAN 10 | VLAN 60 (Fichiers) | 445 | Allow | Accès partages SMB du poste Ubuntu. |
| VLAN 70 (VPN) | VLAN 10/20/30/40/50/60 | Selon besoins | Allow | Accès distant sécurisé. |
| VLAN 80 (Wi‑Fi) | Internet | 80/443 | Allow | Internet seulement. |
| VLAN 80 (Wi‑Fi) | VLAN 60 | * | Deny | Isolation stricte. |
| Any | Any | * | Deny (par défaut) | Politique “deny all”. |

> Objectif **C1.2** : latence acceptable (règles simples, VLAN serveurs dédié). **C1.1** : conformité au plan d’adressage et segmentation de l’Exercice 1.

## 4. Mise en place (procédure synthétique)

### 4.1 Téléchargement des ISO (pré‑requis)

Télécharger les ISO nécessaires depuis les sources officielles et les déposer dans le datastore de l’hyperviseur :

- **Windows Server ISO** (pour AD/DNS)
- **TrueNAS ISO** (serveur de fichiers)
- **Linux Server ISO** (mail, backup, supervision)
- **Ubuntu Desktop ISO** (poste client unique)

> Dans ce dépôt, seules les étapes sont documentées : les ISO ne sont pas inclus.

### 4.2 Préparation des hôtes de virtualisation

1. Installer l’hyperviseur (ESXi/Proxmox) sur **HV‑01** et **HV‑02**.
2. Créer un **vSwitch** avec un **trunk VLAN** vers le switch core.
3. Définir le stockage local (datastore) pour les VM.

### 4.3 Création des VM (ordre recommandé)

1. **VM‑AD01** (AD/DNS)
   - IP : `192.168.60.10` / passerelle `192.168.60.1` / DNS : `192.168.60.10`.
   - Promouvoir en **contrôleur de domaine** `novasante.local`.
   - Créer les **OU** (Personnel, Commercial, RH, Direction, IT).
2. **VM‑FIC01** (TrueNAS)
   - IP : `192.168.60.20`, DNS : `192.168.60.10`.
   - Joindre le domaine AD et activer **SMB**.
   - Créer les partages `METIER`, `USERS` et appliquer les ACL AD.
3. **VM‑MAIL01** (Linux)
   - IP : `192.168.60.30`, DNS : `192.168.60.10`.
   - Installer Postfix/Dovecot **ou** configurer un relais interne (forwardemail).
4. **VM‑CLI01** (Ubuntu Desktop)
   - IP : `192.168.10.50`, passerelle `192.168.10.1`, DNS `192.168.60.10`.
   - Joindre le domaine si souhaité (SSSD/realmd) ou accès SMB simple.

### 4.4 Réseau et pare‑feu

1. Configurer les **VLAN** sur le switch core.
2. Activer le **routage inter‑VLAN** dans pfSense.
3. Appliquer les **règles** du tableau §3.3.

## 5. Accès et tests (à exécuter)

> Objectif : permettre l’accès utilisateur et valider le fonctionnement (demande “il faut que je puisse y accéder”).

### 5.1 Tests d’accès côté client (Ubuntu)

- **DNS** : `nslookup vm-ad01.novasante.local 192.168.60.10`
- **AD** : joindre un poste au domaine puis ouvrir une session AD.
- **Partages** : `smbclient -L //VM-FIC01 -U <user>` puis `smbclient //VM-FIC01/METIER -U <user>`.
- **Mail** : test SMTP/IMAP via client mail interne.

### 5.2 Tests d’accès côté admin

- **RDP/SSH** : accès à chaque VM sur IP statique VLAN 60.
- **Supervision** (si activée) : accès web à Zabbix.
- **Sauvegardes** (si activées) : exécution d’un job Bacula test.

## 6. Captures / preuves de configuration (à fournir)

**Checklist des preuves attendues** :

- **DNS/AD**
  - Capture DNS : zone `novasante.local` + enregistrements A des VM.
  - Capture “AD Users and Computers” : OU par service/équipes.
  - Capture de jonction d’un poste client au domaine.
- **Fichiers**
  - Capture d’un partage SMB (`\\VM-FIC01\METIER`) + ACL liées à un groupe AD.
- **Messagerie (simulation)**
  - Capture d’un service SMTP/IMAP fonctionnel (ou console service mail).
- **pfSense**
  - Capture des règles inter‑VLAN + DHCP (si DHCP centralisé).
- **Poste Ubuntu**
  - Capture de la configuration IP et de l’accès aux partages SMB.

> Ces captures seront ajoutées au dossier `docs/preuves/` une fois la maquette réalisée.

## 7. Schéma réseau / Mapping (rappel)

Le schéma logique mis à jour reprend :
- Internet → pfSense → switch core (trunk VLAN).
- VLAN 60 Serveurs avec les VM listées.
- VLAN par population (Personnel/Commercial/RH/Direction/IT).
- VLAN 70 VPN et VLAN 80 Wi‑Fi isolé.

Le schéma Visio/diagramme joint à l’Exercice 1 reste la référence.

## 8. Points de validation (tests rapides)

- Résolution DNS depuis un poste client (ping `vm-ad01.novasante.local`).
- Ouverture session AD sur poste client.
- Accès aux partages SMB selon groupe.
- Accès mail interne (test SMTP/IMAP).
- Vérification règles pare‑feu inter‑VLAN.

---

**Lien compétences**
- **C3.2** : ressources VM équilibrées, charges réparties.
- **C1.2** : QoS simple via VLAN et règles ciblées.
- **C1.1** : conformité au plan d’architecture de l’Exercice 1.
