-- migration 016: authorized referral centers and referral workflow
-- statement
CREATE TABLE referral_centers (
  id CHAR(36) NOT NULL,
  site_id CHAR(36) NOT NULL,
  institution_id CHAR(36) NOT NULL,
  district_id BIGINT UNSIGNED NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_by_user_id CHAR(36) NOT NULL,
  updated_by_user_id CHAR(36) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_referral_centers_site_district (site_id, district_id),
  KEY idx_referral_centers_lookup (institution_id, district_id, active, is_primary),
  CONSTRAINT fk_referral_centers_site FOREIGN KEY (site_id) REFERENCES sites(id),
  CONSTRAINT fk_referral_centers_institution FOREIGN KEY (institution_id) REFERENCES institutions(id),
  CONSTRAINT fk_referral_centers_district FOREIGN KEY (district_id) REFERENCES districts(id),
  CONSTRAINT fk_referral_centers_created_by FOREIGN KEY (created_by_user_id) REFERENCES users(id),
  CONSTRAINT fk_referral_centers_updated_by FOREIGN KEY (updated_by_user_id) REFERENCES users(id)
) ENGINE=InnoDB;
-- statement
CREATE TABLE incident_referrals (
  id CHAR(36) NOT NULL,
  incident_id CHAR(36) NOT NULL,
  institution_type VARCHAR(30) NOT NULL,
  referral_center_id CHAR(36) NOT NULL,
  destination_site_id CHAR(36) NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'pending_center',
  forwarding_reason VARCHAR(1000) NULL,
  decision_reason VARCHAR(1000) NULL,
  forwarded_by_user_id CHAR(36) NULL,
  decided_by_user_id CHAR(36) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_incident_referrals_type (incident_id, institution_type),
  KEY idx_incident_referrals_center_status (referral_center_id, status, created_at),
  KEY idx_incident_referrals_destination_status (destination_site_id, status, created_at),
  CONSTRAINT fk_incident_referrals_incident FOREIGN KEY (incident_id) REFERENCES incidents(id),
  CONSTRAINT fk_incident_referrals_center FOREIGN KEY (referral_center_id) REFERENCES referral_centers(id),
  CONSTRAINT fk_incident_referrals_destination FOREIGN KEY (destination_site_id) REFERENCES sites(id),
  CONSTRAINT fk_incident_referrals_forwarded_by FOREIGN KEY (forwarded_by_user_id) REFERENCES users(id),
  CONSTRAINT fk_incident_referrals_decided_by FOREIGN KEY (decided_by_user_id) REFERENCES users(id),
  CONSTRAINT chk_incident_referrals_type CHECK (institution_type IN ('pnp', 'samu', 'bomberos', 'municipalidad')),
  CONSTRAINT chk_incident_referrals_status CHECK (status IN ('pending_center', 'sent', 'accepted', 'rejected'))
) ENGINE=InnoDB;
-- statement
CREATE TABLE incident_referral_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  referral_id CHAR(36) NOT NULL,
  actor_user_id CHAR(36) NULL,
  event_type VARCHAR(30) NOT NULL,
  previous_status VARCHAR(30) NULL,
  new_status VARCHAR(30) NOT NULL,
  destination_site_id CHAR(36) NULL,
  reason VARCHAR(1000) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_incident_referral_history_referral_time (referral_id, created_at),
  CONSTRAINT fk_incident_referral_history_referral FOREIGN KEY (referral_id) REFERENCES incident_referrals(id),
  CONSTRAINT fk_incident_referral_history_actor FOREIGN KEY (actor_user_id) REFERENCES users(id),
  CONSTRAINT fk_incident_referral_history_destination FOREIGN KEY (destination_site_id) REFERENCES sites(id)
) ENGINE=InnoDB;
